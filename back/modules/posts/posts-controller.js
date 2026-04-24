const postsService = require('./posts-service');

class postsController {
    // async set(req, res, next) {
    //     try {
    //         const { data } = req.body;
    //         await postsService.set(data);
    //         return res.json('ok');
    //     } catch (e) {
    //         next(e);
    //     }
    // }

    // async get(req, res, next) {
    //     try {
    //         const { type } = req.query;

    //         const scores = await postsService.get(type);
    //         return res.json(scores);
    //     } catch (e) {
    //         next(e);
    //     }
    // }

    async post(req, res, next) {
        try {
            const { folderName, description } = req.body;
            const file = req.file; // multer инфо
            const post = await postsService.post({
                folderName,
                description,
                filePath: file ? file.path : null,
                fileName: file ? file.filename : null,
                mimeType: file ? file.mimetype : null,
                size: file ? file.size : null,
            });
            return res.json({ ok: true, post });
        } catch (e) {
            next(e);
        }
    }

    async getAll(req, res, next){
        try {
            const list = await postsService.getAll();
            return res.json(list);
        } catch (e) {
            next(e);
        }
    }

    async delete(req, res, next){
        try {
            const result = await postsService.delete(req.body.id)
            return res.json(result);
        } catch (e) {
            next(e);
        }
    }

    async getVideo(req, res, next) {
        try {
            const { folderName } = req.query;

            if (!folderName) {
                return res.status(400).json({ message: "folderName is required" });
            }

            const result = await postsService.getVideo(folderName);

            if (!result) {
                return res.status(404).json({ message: "No video found" });
            }

            return res.json(result);

        } catch (e) {
            next(e);
        }
    }
}

module.exports = new postsController();