import { useRef, useState, useEffect } from "react";
import '../styles/FileDropzone.scss';

export default function FileDropzone({ onFileSelect }) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);

  function handleFile(selectedFile) {
    if (!selectedFile) return;

    setFile(selectedFile);
    onFileSelect?.(selectedFile);
  }

  function handleDrop(e) {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    handleFile(droppedFile);
  }

  function handleDragOver(e) {
    e.preventDefault();
  }

  function handleClick() {
    inputRef.current.click();
  }

  function handleChange(e) {
    const selectedFile = e.target.files[0];
    handleFile(selectedFile);
  }

  // 🔥 создаём preview
  useEffect(() => {
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return (
    <div
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className="FileDropzone"
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        onChange={handleChange}
      />

      {!file && (
        <div className="placeholder">
          Drag & drop file here or click to select
        </div>
      )}

      {/* 🔥 PREVIEW */}
      {file && (
        <div className="preview">
          {file.type.startsWith("image/") && (
            <img src={preview} alt="preview" />
          )}

          {file.type.startsWith("video/") && (
            <video src={preview} controls />
          )}

          {!file.type.startsWith("image/") &&
           !file.type.startsWith("video/") && (
            <div className="file-info">
              📄 {file.name}
            </div>
          )}
        </div>
      )}
    </div>
  );
}