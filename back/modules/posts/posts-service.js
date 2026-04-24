require('dotenv').config();
const postsModel = require('./posts-model');
const fs = require('fs/promises');

class postsService {
    async post(data) {
        if (!data?.folderName) {
            throw new Error('folderName is required');
        }

        const createdPost = await postsModel.create({
            folderName: data.folderName,
            description: data.description || '',
            filePath: data.filePath || null,
            fileName: data.fileName || null,
            mimeType: data.mimeType || null,
            size: data.size || null,
        });

        return createdPost;
    }

    async getAll(){
        return await postsModel.find().sort({ createdAt: -1 });
    }

    async delete(id){
        const post = await postsModel.findById(id);

        if (!post) {
            return 'ok';
        }

        if (post.filePath) {
            try {
                await fs.unlink(post.filePath);
            } catch (error) {
                if (error.code !== 'ENOENT') {
                    throw error;
                }
            }
        }

        await postsModel.findByIdAndDelete(id);
        return 'ok';
    }

    async getVideo(folderName){

        const normalized = "@" + folderName.replace(/^@/, "");

        const post = await postsModel.findOneAndUpdate(
            {
                folderName: normalized,
                posted: false
            },
            {
                $set: { posted: true }
            },
            {
                sort: { createdAt: 1 },
                new: true
            }
        );

        if (!post) return null;

        // 👇 формируем URL
        const fileUrl = `http://192.168.0.4:5000/uploads/${post.folderName}/${post.fileName}`;

        return {
            ...post.toObject(),
            url: fileUrl
        };
    }
}

module.exports = new postsService();