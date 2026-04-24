import { makeAutoObservable } from "mobx";
import api from '../api';
import toast from "react-hot-toast";

class AddStore {
  formData = {
    folderName: "",
    description: "",
    file: null,
  };

  constructor() {
    makeAutoObservable(this);
  }

  async collectFormData(data) {
    this.formData = {
      folderName: data.folderName || "",
      description: data.description || "",
      file: data.file || null,
    };
  
    const formData = new FormData();
    formData.append("folderName", this.formData.folderName);
    formData.append("description", this.formData.description);
    if (this.formData.file) {
      formData.append("file", this.formData.file);
    }
    try {
      const res = await api.post("/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
  
      toast.success("Video added!");
      
      return res.data;
    } catch (error) {
      toast.error(`Error ${error}`)
    }

  }
}

export default new AddStore();