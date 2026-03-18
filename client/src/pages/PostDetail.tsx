import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Post, Comment } from '../types';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  MoreHorizontal,
  ArrowLeft,
  Send,
  Paperclip,
  Image as ImageIcon,
  Trash2,
  Edit2,
  Pin,
  X,
  User as UserIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const PostDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPost = async () => {
    try {
      const res = await fetch(`/api/posts/${id}?userId=${user?.id}`);
      if (!res.ok) throw new Error('Không tìm thấy bài viết');
      const data = await res.json();
      setPost(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/posts/${id}/comments`);
      const data = await res.json();
      setComments(data);
    } catch (err) {
      console.error('Error fetching comments:', err);
    }
  };

  useEffect(() => {
    if (id) {
      fetchPost();
      fetchComments();
    }
  }, [id, user]);

  const handleLike = async () => {
    if (!post || !user) return;
    const res = await fetch(`/api/posts/${post.id}/like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.id }),
    });
    if (res.ok) {
      setPost({
        ...post,
        isLiked: !post.isLiked,
        likesCount: post.isLiked ? post.likesCount - 1 : post.likesCount + 1
      });
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !user || !post) return;

    const res = await fetch(`/api/posts/${post.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: user.id,
        content: newComment,
        parentId: replyTo?.id
      }),
    });

    if (res.ok) {
      setNewComment('');
      setReplyTo(null);
      fetchComments();
      setPost({ ...post, commentsCount: post.commentsCount + 1 });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-2xl mx-auto p-8 text-center bg-white rounded-3xl shadow-sm border border-stone-200">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <X size={32} />
        </div>
        <h2 className="text-xl font-bold text-stone-800 mb-2">{error || 'Bài viết không tồn tại'}</h2>
        <button 
          onClick={() => navigate('/')}
          className="text-indigo-600 font-bold hover:underline"
        >
          Quay lại bảng tin
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center space-x-2 text-stone-600 hover:text-indigo-600 transition-colors font-bold"
      >
        <ArrowLeft size={20} />
        <span>Quay lại</span>
      </button>

      <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-indigo-100 overflow-hidden border border-stone-100">
                {post.userAvatar ? (
                  <img src={post.userAvatar} alt={post.userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <UserIcon size={20} className="m-2.5 text-indigo-600" />
                )}
              </div>
              <div>
                <h3 className="font-bold text-stone-800">{post.userName}</h3>
                <p className="text-xs text-stone-400">{new Date(post.createdAt).toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-stone-700 whitespace-pre-wrap leading-relaxed">{post.content}</p>
            
            {post.image && (
              <div className="rounded-2xl overflow-hidden border border-stone-100">
                <img src={post.image} alt="Post content" className="w-full h-auto" referrerPolicy="no-referrer" />
              </div>
            )}

            {post.file && (
              <a 
                href={post.file} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center space-x-3 p-4 bg-stone-50 rounded-2xl border border-stone-100 hover:bg-stone-100 transition-colors group"
              >
                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-stone-400 group-hover:text-indigo-600 transition-colors">
                  <Paperclip size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-stone-700 truncate">{post.fileName || 'Tài liệu đính kèm'}</p>
                  <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">Nhấn để xem chi tiết</p>
                </div>
              </a>
            )}
          </div>

          <div className="flex items-center justify-between mt-6 pt-6 border-t border-stone-50">
            <div className="flex items-center space-x-6">
              <button 
                onClick={handleLike}
                className={`flex items-center space-x-2 transition-colors ${post.isLiked ? 'text-red-500' : 'text-stone-500 hover:text-red-500'}`}
              >
                <Heart size={20} fill={post.isLiked ? 'currentColor' : 'none'} />
                <span className="text-sm font-bold">{post.likesCount}</span>
              </button>
              <div className="flex items-center space-x-2 text-stone-500">
                <MessageCircle size={20} />
                <span className="text-sm font-bold">{post.commentsCount}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-stone-50/50 p-6 border-t border-stone-100">
          <h4 className="font-bold text-stone-800 mb-6 flex items-center space-x-2">
            <MessageCircle size={18} className="text-indigo-600" />
            <span>Bình luận ({post.commentsCount})</span>
          </h4>

          <form onSubmit={handleComment} className="mb-8">
            {replyTo && (
              <div className="mb-2 flex items-center justify-between bg-indigo-50 px-3 py-1.5 rounded-lg">
                <p className="text-xs text-indigo-600">
                  Đang trả lời <strong>{replyTo.userName}</strong>
                </p>
                <button onClick={() => setReplyTo(null)} className="text-indigo-600"><X size={14} /></button>
              </div>
            )}
            <div className="relative">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Viết bình luận của bạn..."
                className="w-full bg-white border border-stone-200 rounded-2xl p-4 pr-12 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none min-h-[100px]"
              />
              <button 
                type="submit"
                disabled={!newComment.trim()}
                className="absolute bottom-4 right-4 p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                <Send size={18} />
              </button>
            </div>
          </form>

          <div className="space-y-6">
            {comments.filter(c => !c.parentId).map(comment => (
              <div key={comment.id} className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-stone-200 overflow-hidden flex-shrink-0">
                    {comment.userAvatar ? (
                      <img src={comment.userAvatar} alt={comment.userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <UserIcon size={16} className="m-2 text-stone-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="bg-white p-4 rounded-2xl border border-stone-100 shadow-sm">
                      <p className="font-bold text-stone-800 text-sm mb-1">{comment.userName}</p>
                      <p className="text-stone-600 text-sm leading-relaxed">{comment.content}</p>
                    </div>
                    <div className="flex items-center space-x-4 mt-2 ml-2">
                      <span className="text-[10px] text-stone-400">{new Date(comment.createdAt).toLocaleString()}</span>
                      <button 
                        onClick={() => {
                          setReplyTo(comment);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:underline uppercase tracking-wider"
                      >
                        Trả lời
                      </button>
                    </div>
                  </div>
                </div>

                {/* Replies */}
                {comments.filter(r => r.parentId === comment.id).map(reply => (
                  <div key={reply.id} className="ml-11 flex items-start space-x-3">
                    <div className="w-6 h-6 rounded-full bg-stone-200 overflow-hidden flex-shrink-0">
                      {reply.userAvatar ? (
                        <img src={reply.userAvatar} alt={reply.userName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <UserIcon size={12} className="m-1.5 text-stone-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="bg-white p-3 rounded-2xl border border-stone-100 shadow-sm">
                        <p className="font-bold text-stone-800 text-xs mb-1">{reply.userName}</p>
                        <p className="text-stone-600 text-sm leading-relaxed">{reply.content}</p>
                      </div>
                      <div className="flex items-center space-x-4 mt-1.5 ml-2">
                        <span className="text-[10px] text-stone-400">{new Date(reply.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostDetail;
