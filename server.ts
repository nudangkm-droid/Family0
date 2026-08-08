import express from "express";
import path from "path";
import cookieParser from "cookie-parser";
import { google } from "googleapis";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

const appUrl = process.env.APP_URL || `http://localhost:${PORT}`;
const clientId = process.env.OAUTH_CLIENT_ID || "";
const clientSecret = process.env.OAUTH_CLIENT_SECRET || "";
const redirectUri = `${appUrl.replace(/\/$/, "")}/api/auth/callback`;

function getOAuth2Client() {
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

// Check auth status
app.get("/api/auth/status", async (req, res) => {
  const tokensCookie = req.cookies.g_tokens;
  if (!tokensCookie) {
    return res.json({ isAuthenticated: false, hasCredentials: Boolean(clientId && clientSecret) });
  }

  try {
    const tokens = JSON.parse(tokensCookie);
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials(tokens);

    // Verify token or get user info
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const userInfo = await oauth2.userinfo.get();

    return res.json({
      isAuthenticated: true,
      hasCredentials: true,
      user: {
        email: userInfo.data.email,
        name: userInfo.data.name,
        picture: userInfo.data.picture,
      },
    });
  } catch (err) {
    console.error("Auth status error:", err);
    return res.json({ isAuthenticated: false, hasCredentials: Boolean(clientId && clientSecret) });
  }
});

// Generate Google Auth URL
app.get("/api/auth/url", (req, res) => {
  if (!clientId || !clientSecret) {
    return res.status(400).json({ error: "OAuth credentials not configured in environment" });
  }

  const oauth2Client = getOAuth2Client();
  const scopes = [
    "https://www.googleapis.com/auth/drive.file",
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
  ];

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: scopes,
    prompt: "consent",
  });

  return res.json({ url: authUrl });
});

// Auth callback endpoint
app.get("/api/auth/callback", async (req, res) => {
  const code = req.query.code as string;
  if (!code) {
    return res.status(400).send("Authorization code missing");
  }

  try {
    const oauth2Client = getOAuth2Client();
    const { tokens } = await oauth2Client.getToken(code);

    res.cookie("g_tokens", JSON.stringify(tokens), {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    // Render close popup / redirect script
    return res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Authentication Successful</title>
        </head>
        <body style="font-family: sans-serif; text-align: center; padding: 40px; background: #f8fafc; color: #0f172a;">
          <h2>เชื่อมต่อกับ Google Drive สำเร็จ!</h2>
          <p>กำลังกลับเข้าสู่แอปพลิเคชัน...</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'OAUTH_SUCCESS' }, '*');
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error("OAuth callback error:", error);
    return res.status(500).send("Authentication failed. Please try again.");
  }
});

// Logout
app.post("/api/auth/logout", (req, res) => {
  res.clearCookie("g_tokens", {
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });
  return res.json({ success: true });
});

// Initialize or Get Google Sheet on Google Drive
app.post("/api/sheets/init", async (req, res) => {
  const tokensCookie = req.cookies.g_tokens;
  if (!tokensCookie) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const tokens = JSON.parse(tokensCookie);
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const drive = google.drive({ version: "v3", auth: oauth2Client });
    const sheets = google.sheets({ version: "v4", auth: oauth2Client });

    // Search for existing file named "Daily_Income_Expense_Tracker"
    const response = await drive.files.list({
      q: "name = 'Daily_Income_Expense_Tracker' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false",
      fields: "files(id, name, webViewLink)",
      spaces: "drive",
    });

    let fileId: string;
    let webViewLink: string;

    if (response.data.files && response.data.files.length > 0) {
      fileId = response.data.files[0].id!;
      webViewLink = response.data.files[0].webViewLink || `https://docs.google.com/spreadsheets/d/${fileId}`;
    } else {
      // Create new Google Spreadsheet
      const spreadsheet = await sheets.spreadsheets.create({
        requestBody: {
          properties: {
            title: "Daily_Income_Expense_Tracker",
          },
          sheets: [
            {
              properties: { title: "Transactions", gridProperties: { frozenRowCount: 1 } },
            },
            {
              properties: { title: "Categories", gridProperties: { frozenRowCount: 1 } },
            },
            {
              properties: { title: "Budgets", gridProperties: { frozenRowCount: 1 } },
            },
          ],
        },
      });

      fileId = spreadsheet.data.spreadsheetId!;
      webViewLink = spreadsheet.data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${fileId}`;

      // Write Header Rows
      await sheets.spreadsheets.values.update({
        spreadsheetId: fileId,
        range: "Transactions!A1:I1",
        valueInputOption: "RAW",
        requestBody: {
          values: [["ID", "Date", "Type", "Amount", "Category", "Payment Method", "Note", "Updated At", "Status"]],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId: fileId,
        range: "Categories!A1:E1",
        valueInputOption: "RAW",
        requestBody: {
          values: [["ID", "Name", "Type", "Icon", "Color"]],
        },
      });

      await sheets.spreadsheets.values.update({
        spreadsheetId: fileId,
        range: "Budgets!A1:C1",
        valueInputOption: "RAW",
        requestBody: {
          values: [["Month", "Category ID", "Budget Amount"]],
        },
      });
    }

    return res.json({
      success: true,
      sheetId: fileId,
      sheetUrl: webViewLink,
    });
  } catch (error: any) {
    console.error("Sheets init error:", error);
    return res.status(500).json({ error: error.message || "Failed to initialize Google Sheet" });
  }
});

// Sync local data to Google Sheet
app.post("/api/sheets/sync", async (req, res) => {
  const tokensCookie = req.cookies.g_tokens;
  if (!tokensCookie) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { sheetId, transactions, categories, budgets } = req.body;
  if (!sheetId) {
    return res.status(400).json({ error: "Sheet ID is required" });
  }

  try {
    const tokens = JSON.parse(tokensCookie);
    const oauth2Client = getOAuth2Client();
    oauth2Client.setCredentials(tokens);

    const sheets = google.sheets({ version: "v4", auth: oauth2Client });

    // Sync Transactions (overwrite Transactions tab after header)
    if (Array.isArray(transactions)) {
      const txRows = transactions.map((t: any) => [
        t.id,
        t.date,
        t.type,
        t.amount,
        t.categoryName || t.categoryId,
        t.paymentMethod || "เงินสด",
        t.note || "",
        t.updatedAt || new Date().toISOString(),
        "Synced",
      ]);

      // Clear existing transaction rows
      await sheets.spreadsheets.values.clear({
        spreadsheetId: sheetId,
        range: "Transactions!A2:I10000",
      });

      if (txRows.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: sheetId,
          range: `Transactions!A2:I${txRows.length + 1}`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: txRows },
        });
      }
    }

    // Sync Categories
    if (Array.isArray(categories)) {
      const catRows = categories.map((c: any) => [c.id, c.name, c.type, c.icon, c.color]);

      await sheets.spreadsheets.values.clear({
        spreadsheetId: sheetId,
        range: "Categories!A2:E500",
      });

      if (catRows.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: sheetId,
          range: `Categories!A2:E${catRows.length + 1}`,
          valueInputOption: "RAW",
          requestBody: { values: catRows },
        });
      }
    }

    // Sync Budgets
    if (Array.isArray(budgets)) {
      const budgetRows = budgets.map((b: any) => [b.month, b.categoryId, b.amount]);

      await sheets.spreadsheets.values.clear({
        spreadsheetId: sheetId,
        range: "Budgets!A2:C500",
      });

      if (budgetRows.length > 0) {
        await sheets.spreadsheets.values.update({
          spreadsheetId: sheetId,
          range: `Budgets!A2:C${budgetRows.length + 1}`,
          valueInputOption: "RAW",
          requestBody: { values: budgetRows },
        });
      }
    }

    return res.json({
      success: true,
      syncedAt: new Date().toISOString(),
      count: transactions ? transactions.length : 0,
    });
  } catch (error: any) {
    console.error("Sheets sync error:", error);
    return res.status(500).json({ error: error.message || "Failed to sync data to Google Sheet" });
  }
});

// Health endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
