const express = require("express");
const app = express();
const path = require("path");
const fs = require("fs");
const multer = require("multer");

require("dotenv").config({ path: path.join(__dirname, ".env") });

const port = process.env.PORT || 8080;
const dataFile = process.env.DATA_FILE || path.join(__dirname, "data.json");
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "public", "images");

fs.mkdirSync(path.dirname(dataFile), { recursive: true });
fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(dataFile)) {
  fs.writeFileSync(dataFile, "{}");
}

// Static folders
app.use(express.static(path.join(__dirname, "/public")));
app.use("/uploads", express.static(uploadDir));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "/views"));

// Multer setup for image uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb){
    cb(null, uploadDir);
  },
  filename: function(req, file, cb){
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Dummy login page
app.get("/", (req, res) => {
  res.render("login");
});

// Login route
app.post("/login", express.urlencoded({ extended: true }), (req, res) => {
  const username = req.body.username.trim();
  const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));

  if(!data[username]){
    data[username] = {
      username,
      bio: "Hey, I am new on InstaPage!",
      followers: Math.floor(Math.random() * 500),
      following: Math.floor(Math.random() * 300),
      profilePic: "/images/default.png"
    };
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
  }

  res.redirect(`/profile/${username}`);
});

// Profile page
app.get("/profile/:username", (req, res) => {
  const username = req.params.username;
  const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));
  if(data[username]){
    res.render("profile", { data: data[username] });
  } else {
    res.send("User not found!");
  }
});

// Upload route
app.post("/upload/:username", upload.single("profilePic"), (req, res) => {
  const username = req.params.username;
  const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));

  if(data[username] && req.file){
    data[username].profilePic = "/uploads/" + req.file.filename;
    fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
  }

  res.redirect(`/profile/${username}`);
});

// Search route
app.get("/search", (req, res) => {
  const query = (req.query.query || "").toLowerCase();
  const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));

  const results = Object.keys(data)
    .filter(u => u.includes(query))
    .map(u => ({
      username: u,
      profilePic: data[u].profilePic,
      bio: data[u].bio,
      followers: data[u].followers,
      following: data[u].following
    }));

  res.json(results);
});

if (require.main === module) {
  app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
}

module.exports = app;
