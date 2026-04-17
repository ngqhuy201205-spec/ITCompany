import { useState } from "react";
import axios from "axios";

export default function PostBox() {
  const [content, setContent] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");

  // chọn ảnh
  const handleImage = (e: any) => {
    const file = e.target.files[0];
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  // đăng bài
  const handlePost = async () => {
    const formData = new FormData();
    formData.append("content", content);
    if (image) formData.append("image", image);

    await axios.post("http://localhost:5000/api/posts", formData);

    alert("Đăng thành công!");
    setContent("");
    setImage(null);
    setPreview("");
  };

  return (
    <div className="postBox">

      <textarea
        placeholder="Bạn đang nghĩ gì?"
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      {/* preview ảnh */}
      {preview && (
        <img src={preview} className="preview" />
      )}

      <div className="actions">
        <input type="file" onChange={handleImage} />
        <button onClick={handlePost}>Đăng</button>
      </div>
    </div>
  );
}