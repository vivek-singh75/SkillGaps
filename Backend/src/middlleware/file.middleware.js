const multer = require("multer");
const AppError = require("../utils/AppError");



const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 3 * 1024 * 1024 // 3MB size
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            cb(new AppError("Only PDF files are allowed", 400), false);
        }
    }
});

module.exports = upload;