import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Document } from '../types';
import { FileText, Download, Upload, Search, Filter, File as FileIcon, X, ArrowLeft, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocation, useNavigate } from 'react-router-dom';

const Documents: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [groupId, setGroupId] = useState<number | null>(null);
  const [groupName, setGroupName] = useState<string | null>(null);

  useEffect(() => {
    if (location.state?.groupId) {
      setGroupId(location.state.groupId);
      setGroupName(location.state.groupName);
    }
  }, [location.state]);

  const fetchDocuments = async () => {
    const url = groupId ? `/api/documents?groupId=${groupId}` : '/api/documents';
    const res = await fetch(url);
    const data = await res.json();
    setDocuments(data);
  };

  useEffect(() => {
    fetchDocuments();
  }, [groupId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', user!.id.toString());
    if (groupId) formData.append('groupId', groupId.toString());

    try {
      await fetch('/api/documents', {
        method: 'POST',
        body: formData,
      });
      fetchDocuments();
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = async (id: number) => {
    if (window.confirm('Bạn có chắc chắn muốn xóa tài liệu này?')) {
      try {
        const res = await fetch(`/api/documents/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user?.id })
        });
        if (res.ok) {
          fetchDocuments();
        } else {
          const data = await res.json();
          alert(data.error);
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const filteredDocs = documents.filter(doc => 
    doc.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">
            {groupName ? `Tài liệu nhóm: ${groupName}` : 'Kho tài liệu'}
          </h1>
          <p className="text-stone-500">
            {groupName ? `Các tài liệu được chia sẻ trong nhóm ${groupName}` : 'Lưu trữ và chia sẻ tài liệu nội bộ công ty'}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {groupId && (
            <button 
              onClick={() => {
                setGroupId(null);
                setGroupName(null);
                navigate('/documents', { replace: true, state: {} });
              }}
              className="px-4 py-3 text-stone-500 hover:text-stone-800 font-bold text-sm flex items-center space-x-2"
            >
              <ArrowLeft size={18} />
              <span>Xem tất cả</span>
            </button>
          )}
          <label className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold flex items-center justify-center space-x-2 transition-all shadow-md cursor-pointer active:scale-95">
            <Upload size={20} />
            <span>{isUploading ? 'Đang tải lên...' : 'Tải lên tài liệu'}</span>
            <input type="file" className="hidden" onChange={handleFileUpload} disabled={isUploading} />
          </label>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-stone-200 overflow-hidden">
        <div className="p-4 border-b border-stone-100 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm kiếm tài liệu..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-stone-50 border border-stone-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex items-center space-x-2">
            <button className="p-2 text-stone-500 hover:bg-stone-50 rounded-lg flex items-center space-x-2 text-sm font-medium">
              <Filter size={18} />
              <span>Lọc</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-bold">Tên tài liệu</th>
                <th className="px-6 py-4 font-bold">Kích thước</th>
                <th className="px-6 py-4 font-bold">Người đăng</th>
                <th className="px-6 py-4 font-bold">Ngày đăng</th>
                <th className="px-6 py-4 font-bold text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                        <FileIcon size={20} />
                      </div>
                      <span className="font-medium text-stone-800">{doc.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-stone-500">{formatSize(doc.size)}</td>
                  <td className="px-6 py-4 text-sm text-stone-500">{doc.userName}</td>
                  <td className="px-6 py-4 text-sm text-stone-500">{new Date(doc.createdAt).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <a 
                        href={doc.url} 
                        download={doc.name}
                        className="inline-flex items-center justify-center p-2 text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors"
                      >
                        <Download size={20} />
                      </a>
                      {(user?.role === 'admin' || user?.role === 'manager' || doc.uploadedBy === user?.id) && (
                        <button 
                          onClick={() => handleDeleteDocument(doc.id)}
                          className="p-2 text-stone-300 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                        >
                          <Trash2 size={20} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredDocs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-stone-400">
                    Không tìm thấy tài liệu nào
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Documents;
