import { useEffect } from "react"
import AllStore from "../stores/AllStore"
import '../styles/All.scss';
import Button from "../components/Button";
import { observer } from "mobx-react-lite";

export default observer(() => {
    const API_URL = (import.meta.env.VITE_API_URL).toString().replace(/\/$/, "");

    useEffect(() => {
        AllStore.getAll();
    }, [])

    const deleteVideo = (id) => {
        AllStore.delete(id);
    }

    return (
        <div className='page'>
            {
                AllStore.list.map((el, index) => (
                    <div className='All_item'>
                        <p className="All_item_acc All_item_el">{el.folderName}</p>
                        {el.fileName ? (
                            <video
                                className="All_item_preview All_item_el"
                                src={`${API_URL}/uploads/${el.folderName}/${el.fileName}`}
                                controls
                                preload="metadata"
                            />
                        ) : null}
                        <a
                            href={`${API_URL}/uploads/${el.folderName}/${el.fileName}`}
                            target="_blank"
                            rel="noreferrer"
                            className="All_item_el"
                        >
                            Open video
                        </a>
                        <p className="All_item_el">Posted: {el.posted ? 'True' : 'False'}</p>
                        <p className="All_item_el">{el.description}</p>
                        <Button onClick={() => deleteVideo(el._id)} text={'Delete'}/>
                    </div>
                ))
            }
        </div>
    )
})