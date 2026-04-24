import { useState } from "react"
import Button from "../components/Button"
import Description from "../components/Description"
import FolderCreator from "../components/FolderCreator"
import FileDD from '../components/FileDD'
import AddStore from "../stores/AddStore"

export default () => {
    const [folderName, setFolderName] = useState("")
    const [description, setDescription] = useState("")
    const [file, setFile] = useState(null)

    const handleSave = () => {
        AddStore.collectFormData({
            folderName,
            description,
            file,
        })
    }

    return (
        <div className='page'>
            <FolderCreator
                value={folderName}
                onChange={(e) => setFolderName(e.target.value)}
            />
            <Description
                value={description}
                onChange={(e) => setDescription(e.target.value)}
            />
            <FileDD
                file={file}
                onFileSelect={setFile}
            />
            <Button text={'Save'} onClick={handleSave}/>
        </div>
    )
}
