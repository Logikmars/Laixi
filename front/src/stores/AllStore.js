import { makeAutoObservable, toJS } from "mobx";
import api from '../api';
import toast from "react-hot-toast";

class AllStore {

  list = [];
  
  constructor() {
    makeAutoObservable(this);
  }

  get plainList() {
    return toJS(this.list);
  }

  async getAll() {
    const { data } = await api.get('/getAll');
    this.list = data;
    console.log(this.plainList);
    return data;
  }

  async delete(id) {
    try {
        const res = await api.delete('/delete', { data: { id } })
        toast.success("Video deleted");
        return res;
    } catch (error) {
        toast.error(`Error ${error}`)
    }
  }

}

export default new AllStore();