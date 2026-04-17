import { useEffect, useState } from "react";
import axios from "axios";

export default function PostList() {
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    axios.get("http://localhost:5000/api/posts")
      .then(res => setPosts(res.data));
  }, []);

  return (
    <div>
      {posts.map((p) => (
        <div className="post" key={p._id}>
          <p>{p.content}</p>

          {p.image && (
            <img
              src={`http://localhost:5000/${p.image}`}
              className="post-img"
            />
          )}
        </div>
      ))}
    </div>
  );
}