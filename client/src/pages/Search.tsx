import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { User, Post, Group } from '../types';
import { 
  Search as SearchIcon, 
  User as UserIcon, 
  MessageSquare, 
  Users, 
  Heart, 
  MessageCircle,
  Calendar,
  FileText,
  Download
} from 'lucide-react';
import { motion } from 'motion/react';

const Search: React.FC = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const [activeTab, setActiveTab] = useState<'all' | 'users' | 'posts' | 'groups' | 'documents'>('all');
  const [results, setResults] = useState<{
    users: User[];
    posts: Post[];
    groups: Group[];
    documents: any[];
  }>({ users: [], posts: [], groups: [], documents: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (query) {
      const fetchResults = async () => {
        setLoading(true);
        try {
          const [usersRes, postsRes, groupsRes, docsRes] = await Promise.all([
            fetch(`/api/search/users?q=${query}`),
            fetch(`/api/search/posts?q=${query}`),
            fetch(`/api/search/groups?q=${query}`),
            fetch(`/api/search/documents?q=${query}`)
          ]);

          const [users, posts, groups, documents] = await Promise.all([
            usersRes.json(),
            postsRes.json(),
            groupsRes.json(),
            docsRes.json()
          ]);

          setResults({ users, posts, groups, documents });
        } catch (error) {
          console.error('Search error:', error);
        } finally {
          setLoading(false);
        }
      };
      fetchResults();
    }
  }, [query]);

  const tabs = [
    { id: 'all', label: 'Tất cả' },
    { id: 'users', label: 'Đồng nghiệp' },
    { id: 'posts', label: 'Bài viết' },
    { id: 'groups', label: 'Phòng ban/Nhóm' },
    { id: 'documents', label: 'Tài liệu' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl shadow-sm border border-stone-200 p-6">
        <h1 className="text-2xl font-bold text-stone-800 mb-2">Kết quả tìm kiếm</h1>
        <p className="text-stone-500">Tìm thấy kết quả cho: <span className="font-semibold text-indigo-600">"{query}"</span></p>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-hide">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-6 py-2 rounded-full text-sm font-bold transition-all whitespace-nowrap ${
              activeTab === tab.id 
                ? 'bg-indigo-600 text-white shadow-md' 
                : 'bg-white text-stone-500 border border-stone-200 hover:bg-stone-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Users Section */}
          {(activeTab === 'all' || activeTab === 'users') && results.users.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center space-x-2 text-stone-400">
                <UserIcon size={18} />
                <h2 className="text-sm font-bold uppercase tracking-wider">Đồng nghiệp ({results.users.length})</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.users.map(u => (
                  <Link 
                    key={u.id} 
                    to={`/profile/${u.id}`}
                    className="bg-white p-4 rounded-2xl border border-stone-200 flex items-center space-x-4 hover:shadow-md transition-all group"
                  >
                    <div className="w-12 h-12 rounded-full bg-indigo-100 overflow-hidden border border-stone-100">
                      {u.avatar ? (
                        <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <UserIcon className="w-full h-full p-3 text-indigo-600" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-stone-800 group-hover:text-indigo-600 transition-colors">{u.name}</h3>
                      <p className="text-xs text-stone-500">{u.position} • {u.department}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Groups Section */}
          {(activeTab === 'all' || activeTab === 'groups') && results.groups.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center space-x-2 text-stone-400">
                <Users size={18} />
                <h2 className="text-sm font-bold uppercase tracking-wider">Phòng ban & Nhóm ({results.groups.length})</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.groups.map(g => (
                  <Link 
                    key={g.id} 
                    to="/groups" 
                    state={{ groupId: g.id, groupName: g.name }}
                    className="bg-white p-4 rounded-2xl border border-stone-200 flex items-center space-x-4 hover:shadow-md transition-all group"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                      <Users size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-stone-800 group-hover:text-indigo-600 transition-colors">{g.name}</h3>
                      <p className="text-xs text-stone-500 line-clamp-1">{g.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Documents Section */}
          {(activeTab === 'all' || activeTab === 'documents') && results.documents.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center space-x-2 text-stone-400">
                <FileText size={18} />
                <h2 className="text-sm font-bold uppercase tracking-wider">Tài liệu ({results.documents.length})</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.documents.map(doc => (
                  <div 
                    key={doc.id}
                    className="bg-white p-4 rounded-2xl border border-stone-200 flex items-center justify-between hover:shadow-md transition-all group"
                  >
                    <div className="flex items-center space-x-4 overflow-hidden">
                      <div className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-600 flex-shrink-0">
                        <FileText size={24} />
                      </div>
                      <div className="overflow-hidden">
                        <h3 className="font-bold text-stone-800 truncate">{doc.name}</h3>
                        <p className="text-[10px] text-stone-400 uppercase font-bold tracking-wider">{doc.type} • {(doc.size / 1024).toFixed(1)} KB</p>
                      </div>
                    </div>
                    <a 
                      href={doc.url} 
                      download={doc.name}
                      className="p-2 text-stone-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
                    >
                      <Download size={20} />
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Posts Section */}
          {(activeTab === 'all' || activeTab === 'posts') && results.posts.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center space-x-2 text-stone-400">
                <MessageSquare size={18} />
                <h2 className="text-sm font-bold uppercase tracking-wider">Bài viết ({results.posts.length})</h2>
              </div>
              <div className="space-y-4">
                {results.posts.map(post => (
                  <motion.div 
                    key={post.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-white rounded-2xl border border-stone-200 p-6 hover:shadow-md transition-all"
                  >
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 overflow-hidden">
                        {post.userAvatar ? (
                          <img src={post.userAvatar} alt={post.userName} className="w-full h-full object-cover" />
                        ) : (
                          <UserIcon className="w-full h-full p-2 text-indigo-600" />
                        )}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-stone-800">{post.userName}</h4>
                        <p className="text-[10px] text-stone-400">{new Date(post.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <p className="text-stone-700 text-sm line-clamp-3 mb-4">{post.content}</p>
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-1 text-stone-400 text-xs">
                        <Heart size={14} />
                        <span>{post.likesCount}</span>
                      </div>
                      <div className="flex items-center space-x-1 text-stone-400 text-xs">
                        <MessageCircle size={14} />
                        <span>{post.commentsCount}</span>
                      </div>
                      <Link 
                        to="/" 
                        state={{ groupId: post.groupId }}
                        className="text-xs font-bold text-indigo-600 hover:underline"
                      >
                        Xem chi tiết
                      </Link>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>
          )}

          {/* No Results */}
          {!loading && results.users.length === 0 && results.posts.length === 0 && results.groups.length === 0 && results.documents.length === 0 && (
            <div className="bg-white rounded-3xl p-12 text-center border border-stone-200">
              <div className="w-16 h-16 bg-stone-50 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-300">
                <SearchIcon size={32} />
              </div>
              <h3 className="text-lg font-bold text-stone-800">Không tìm thấy kết quả</h3>
              <p className="text-stone-500">Thử tìm kiếm với từ khóa khác xem sao!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Search;
