import FileDropzone from "./FileDropzone";

export default function App({ file, onFileSelect }) {
  return (
    <div className="container">
      <FileDropzone onFileSelect={onFileSelect} />

      {file && <p>{file.name}</p>}
    </div>
  );
}