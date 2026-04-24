const Router = require("express").Router;
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const postsController = require("./posts-controller");
const router = new Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const folderName = (req.body.folderName || "default").replace(/[^a-zA-Z0-9_-]/g, "_");
    const uploadDir = path.join(__dirname, "..", "..", "uploads", folderName);

    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, "_");
    cb(null, `${Date.now()}-${base}${ext}`);
  },
});

const upload = multer({ storage });

router.post("/", upload.single("file"), postsController.post);
router.get('/getAll', postsController.getAll);
router.delete('/delete', postsController.delete)
router.get('/video', postsController.getVideo)

module.exports = router;