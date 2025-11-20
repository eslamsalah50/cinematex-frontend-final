
import React from 'react';
import { useState, useEffect, useMemo } from 'react';
import type { Content, Server, Season, Episode, Category, Genre } from '../types';
import { ContentType, categories, genres } from '../types';
import { CloseIcon } from './icons/CloseIcon';
import { CheckIcon } from './CheckIcon';
import { PlusIcon } from './icons/PlusIcon';
import ToggleSwitch from './ToggleSwitch';

// --- MODAL FOR SERVER MANAGEMENT ---
interface ServerManagementModalProps {
    episode: Episode;
    onClose: () => void;
    onSave: (servers: Server[]) => void;
}

const ServerManagementModal: React.FC<ServerManagementModalProps> = ({ episode, onClose, onSave }) => {
    const [servers, setServers] = useState<Server[]>(() => {
        // Ensure there are always 4 server slots for the UI, filling with empty ones if needed
        const existing = [...(episode.servers || [])];
        while (existing.length < 4) {
            existing.push({ id: Date.now() + existing.length, name: `سيرفر ${existing.length + 1}`, url: '', downloadUrl: '', isActive: false });
        }
        return existing;
    });

    const handleServerChange = (index: number, field: keyof Server, value: string | boolean) => {
        const updatedServers = [...servers];
        updatedServers[index] = { ...updatedServers[index], [field]: value };
        setServers(updatedServers);
    };

    const handleSaveServers = () => {
        // Filter out empty servers before saving, but keep at least one if needed structure
        // FIX: Just save valid ones with URLs
        const serversToSave = servers.filter(s => s.url && s.url.trim() !== '');
        onSave(serversToSave);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black/80 z-[101] flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-gray-700 rounded-2xl shadow-xl w-full max-w-2xl text-white animate-fade-in-up" onClick={e => e.stopPropagation()}>
                <div className="p-6">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-bold text-[#00A7F8]">إدارة السيرفرات لـ: {episode.title}</h3>
                        <button onClick={onClose}><CloseIcon /></button>
                    </div>
                    <div className="space-y-4 max-h-[60vh] overflow-y-auto p-2">
                        {servers.slice(0, 4).map((server, index) => (
                             <div key={index} className="p-3 bg-gray-600 rounded-lg space-y-2">
                                <div className="flex gap-4 items-center justify-between">
                                  <input value={server.name} onChange={(e) => handleServerChange(index, 'name', e.target.value)} placeholder={`اسم السيرفر ${index + 1}`} className="bg-gray-500 px-2 py-1 rounded w-40"/>
                                  <label className="flex items-center gap-2 cursor-pointer text-sm">
                                    <input type="checkbox" checked={server.isActive} onChange={(e) => handleServerChange(index, 'isActive', e.target.checked)} className="accent-[#00A7F8] w-4 h-4"/> نشط
                                  </label>
                                </div>
                                <input value={server.url} onChange={(e) => handleServerChange(index, 'url', e.target.value)} placeholder={`رابط مشاهدة السيرفر ${index + 1}`} className="w-full bg-gray-500 px-2 py-1 rounded"/>
                            </div>
                        ))}
                         <div className="p-3 bg-gray-600 rounded-lg space-y-2">
                            <label className="font-semibold">رابط التحميل المباشر</label>
                            <input value={servers[0]?.downloadUrl || ''} onChange={(e) => handleServerChange(0, 'downloadUrl', e.target.value)} placeholder="رابط التحميل للحلقة" className="w-full bg-gray-500 px-2 py-1 rounded"/>
                         </div>
                    </div>
                    <div className="flex justify-end gap-4 mt-6 pt-4 border-t border-gray-600">
                        <button type="button" onClick={onClose} className="bg-gray-500 hover:bg-gray-400 text-black font-bold py-2 px-4 rounded-lg">إلغاء</button>
                        <button type="button" onClick={handleSaveServers} className="bg-gradient-to-r from-[#00A7F8] to-[#00FFB0] text-black font-bold py-2 px-6 rounded-lg">حفظ السيرفرات</button>
                    </div>
                </div>
            </div>
        </div>
    );
};


// --- MAIN CONTENT EDIT MODAL ---
interface ContentEditModalProps {
    content: Content | null;
    onClose: () => void;
    onSave: (content: Content) => void;
}

const ContentEditModal: React.FC<ContentEditModalProps> = ({ content, onClose, onSave }) => {
    const isNewContent = content === null;

    const getDefaultFormData = (): Content => ({
        id: '', title: '', description: '', type: ContentType.Movie, poster: '', backdrop: '',
        rating: 0, ageRating: '', categories: [], genres: [], releaseYear: new Date().getFullYear(), cast: [],
        visibility: 'general', seasons: [], servers: [], bannerNote: '', createdAt: '',
        logoUrl: '', isLogoEnabled: false, duration: '', enableMobileCrop: false, mobileCropPosition: 30,
        ...content,
    });

    const [formData, setFormData] = useState<Content>(getDefaultFormData());
    const [editingServersForEpisode, setEditingServersForEpisode] = useState<Episode | null>(null);
    const [isManagingMovieServers, setIsManagingMovieServers] = useState<boolean>(false);

    useEffect(() => {
        setFormData(getDefaultFormData());
    }, [content]);

    // Classification Filtering Logic
    const filteredCategories = useMemo(() => {
        // Common categories (shared)
        const commonCats: Category[] = ['قريباً'];
        
        if (formData.type === ContentType.Movie) {
            // Movies: Remove 'Exclusive for Ramadan', Add 'Eid Movies'
            const movieCats: Category[] = ['افلام عربية', 'افلام تركية', 'افلام اجنبية', 'افلام هندية', 'افلام أنميشن', 'افلام العيد'];
            return [...movieCats, ...commonCats];
        } else {
            // Series: Include 'Exclusive for Ramadan' and 'Ramadan Series'
            const seriesCats: Category[] = ['مسلسلات عربية', 'مسلسلات تركية', 'مسلسلات اجنبية', 'برامج تلفزيونية', 'رمضان', 'برامج رمضان', 'حصرياً لرمضان', 'مسلسلات رمضان'];
            return [...seriesCats, ...commonCats];
        }
    }, [formData.type]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const inputElement = e.target as HTMLInputElement;
    
        if (inputElement.type === 'number') {
            const numericValue = value === '' ? 0 : parseFloat(value);
            setFormData(prev => ({ ...prev, [name]: isNaN(numericValue) ? 0 : numericValue }));
            return;
        }
    
        // Reset seasons if switching from Movie to Series for the first time
        if (name === 'type' && value === ContentType.Series && (!formData.seasons || formData.seasons.length === 0)) {
            setFormData(prev => ({...prev, type: ContentType.Series, seasons: [{ id: Date.now(), seasonNumber: 1, title: 'الموسم 1', episodes: []}]}));
            return;
        }

        setFormData(prev => ({ ...prev, [name]: value } as Content));
    };
    
    // Handle Multi-select for Categories
    const handleCategoryChange = (category: Category) => {
        setFormData(prev => {
            const currentCats = prev.categories || [];
            const newCats = currentCats.includes(category)
                ? currentCats.filter(c => c !== category)
                : [...currentCats, category];
            return { ...prev, categories: newCats };
        });
    };
    
    // Handle Multi-select for Genres
    const handleGenreChange = (genre: Genre) => {
        setFormData(prev => {
            const currentGenres = prev.genres || [];
            const newGenres = currentGenres.includes(genre)
                ? currentGenres.filter(g => g !== genre)
                : [...currentGenres, genre];
            return { ...prev, genres: newGenres };
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title) { alert('الرجاء تعبئة حقول العنوان.'); return; }
        if (formData.categories.length === 0) { alert('الرجاء اختيار تصنيف واحد على الأقل.'); return; }
        const contentToSave: Content = { 
            ...formData, 
            id: formData.id || String(Date.now()),
            createdAt: formData.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        onSave(contentToSave);
    };

    // --- Season & Episode Handlers ---
    const handleAddSeason = () => {
        const newSeasonNumber = (formData.seasons?.length || 0) + 1;
        const newSeason: Season = {
            id: Date.now(),
            seasonNumber: newSeasonNumber,
            title: `الموسم ${newSeasonNumber}`,
            episodes: []
        };
        setFormData(prevFormData => {
            const updatedSeasons = [...(prevFormData.seasons || []), newSeason];
            return { ...prevFormData, seasons: updatedSeasons };
        });
    };

    const handleDeleteSeason = (seasonId: number) => {
        if (window.confirm('هل أنت متأكد من حذف هذا الموسم بكل حلقاته؟')) {
            setFormData(prev => ({
                ...prev,
                seasons: (prev.seasons || []).filter(s => s.id !== seasonId)
            }));
        }
    };

    const handleUpdateSeasonTitle = (seasonId: number, newTitle: string) => {
        setFormData(prev => ({
            ...prev,
            seasons: (prev.seasons || []).map(s => s.id === seasonId ? { ...s, title: newTitle } : s)
        }));
    };

    const handleUpdateSeasonImages = (seasonId: number, field: 'poster' | 'backdrop', value: string) => {
        setFormData(prev => ({
            ...prev,
            seasons: (prev.seasons || []).map(s => s.id === seasonId ? { ...s, [field]: value } : s)
        }));
    };
    
    const handleAddEpisode = (seasonId: number) => {
        setFormData(prevFormData => {
            const season = prevFormData.seasons?.find(s => s.id === seasonId);
            if (!season) return prevFormData;
            
            const newEpisodeNumber = (season.episodes.length || 0) + 1;
            const newEpisode: Episode = {
                id: Date.now(),
                title: `الحلقة ${newEpisodeNumber}`,
                thumbnail: '',
                duration: 45,
                progress: 0,
                servers: []
            };
            const updatedSeason = { ...season, episodes: [...season.episodes, newEpisode] };
            
            const updatedSeasons = (prevFormData.seasons || []).map(s => s.id === updatedSeason.id ? updatedSeason : s);
            return { ...prevFormData, seasons: updatedSeasons };
        });
    };
    
    const handleDeleteEpisode = (seasonId: number, episodeId: number) => {
        setFormData(prevFormData => {
            const seasonToUpdate = prevFormData.seasons?.find(s => s.id === seasonId);
            if (!seasonToUpdate) return prevFormData;

            const updatedEpisodes = seasonToUpdate.episodes.filter(e => e.id !== episodeId);
            const updatedSeason = { ...seasonToUpdate, episodes: updatedEpisodes };

            return {
                ...prevFormData,
                seasons: (prevFormData.seasons || []).map(s => s.id === updatedSeason.id ? updatedSeason : s)
            };
        });
    };

    const handleUpdateEpisodeTitle = (seasonId: number, episodeId: number, newTitle: string) => {
        setFormData(prevFormData => {
            const seasonToUpdate = prevFormData.seasons?.find(s => s.id === seasonId);
            if (!seasonToUpdate) return prevFormData;

            const updatedEpisodes = seasonToUpdate.episodes.map(e => 
                e.id === episodeId ? { ...e, title: newTitle } : e
            );
            const updatedSeason = { ...seasonToUpdate, episodes: updatedEpisodes };

            return {
                ...prevFormData,
                seasons: (prevFormData.seasons || []).map(s => s.id === updatedSeason.id ? updatedSeason : s)
            };
        });
    };

    const handleUpdateEpisodeServers = (servers: Server[]) => {
        if (!editingServersForEpisode) return;
        
        setFormData(prevFormData => {
            const seasonToUpdate = prevFormData.seasons?.find(s => s.episodes.some(e => e.id === editingServersForEpisode.id));
            if (!seasonToUpdate) return prevFormData;

            const updatedEpisodes = seasonToUpdate.episodes.map(e => 
                e.id === editingServersForEpisode.id ? { ...e, servers } : e
            );
            const updatedSeason = { ...seasonToUpdate, episodes: updatedEpisodes };
            
            return {
                ...prevFormData,
                seasons: (prevFormData.seasons || []).map(s => s.id === updatedSeason.id ? updatedSeason : s)
            };
        });
    };
    
    const handleUpdateMovieServers = (servers: Server[]) => {
        setFormData(prev => ({ ...prev, servers }));
    };

    return (
        <>
            <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4" onClick={onClose}>
                <div className="bg-gray-800 rounded-2xl shadow-xl w-full max-w-4xl text-white animate-fade-in-up" onClick={e => e.stopPropagation()}>
                    <form onSubmit={handleSubmit} className="p-6 md:p-8 max-h-[90vh] overflow-y-auto custom-scrollbar">
                        
                        <div className="flex justify-between items-center mb-6">
                             <h2 className="text-2xl font-bold">{isNewContent ? 'إضافة محتوى جديد' : 'تعديل المحتوى'}</h2>
                             <button type="button" onClick={onClose}><CloseIcon /></button>
                        </div>

                        {/* --- SECTION 1: TYPE SELECTION --- */}
                        <div className="bg-gray-700/30 p-4 rounded-xl mb-6 border border-gray-700">
                            <label className="block text-sm font-bold text-gray-300 mb-3">نوع المحتوى</label>
                            <div className="flex gap-4">
                                <label className={`flex-1 cursor-pointer text-center py-3 rounded-lg border-2 transition-all ${formData.type === ContentType.Movie ? 'border-[#00A7F8] bg-[#00A7F8]/10 text-[#00A7F8] font-bold' : 'border-gray-600 text-gray-400 hover:bg-gray-700'}`}>
                                    <input type="radio" name="type" value={ContentType.Movie} checked={formData.type === ContentType.Movie} onChange={handleChange} className="hidden" />
                                    🎬 فيلم
                                </label>
                                <label className={`flex-1 cursor-pointer text-center py-3 rounded-lg border-2 transition-all ${formData.type === ContentType.Series ? 'border-[#00FFB0] bg-[#00FFB0]/10 text-[#00FFB0] font-bold' : 'border-gray-600 text-gray-400 hover:bg-gray-700'}`}>
                                    <input type="radio" name="type" value={ContentType.Series} checked={formData.type === ContentType.Series} onChange={handleChange} className="hidden" />
                                    📺 مسلسل
                                </label>
                            </div>
                        </div>

                         {/* --- SECTION 2: BASIC DETAILS --- */}
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                            <div className="md:col-span-2">
                                <h3 className="text-lg font-semibold text-gray-200 border-b border-gray-700 pb-2 mb-4">بيانات أساسية</h3>
                            </div>

                            {/* Title & Logo */}
                            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="md:col-span-2">
                                     <label className="block text-xs text-gray-400 mb-1">عنوان العمل</label>
                                     <input name="title" value={formData.title || ''} onChange={handleChange} placeholder="العنوان" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2" required />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <label className="block text-xs text-gray-400">الشعار (اختياري)</label>
                                    <div className="flex items-center gap-2 bg-gray-700/50 border border-gray-600 rounded-lg p-1.5">
                                        <input name="logoUrl" value={formData.logoUrl || ''} onChange={handleChange} placeholder="رابط الصورة" className="w-full bg-transparent border-none text-sm px-2 focus:ring-0" />
                                        <ToggleSwitch checked={formData.isLogoEnabled || false} onChange={(val) => setFormData(prev => ({ ...prev, isLogoEnabled: val }))} className="scale-75" />
                                    </div>
                                </div>
                            </div>

                            {/* Year & Duration */}
                            <div>
                                <label className="block text-xs text-gray-400 mb-1">سنة الإصدار</label>
                                <input name="releaseYear" type="number" value={formData.releaseYear || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2" />
                            </div>
                            {formData.type === ContentType.Movie ? (
                                <div>
                                    <label className="block text-xs text-gray-400 mb-1">المدة</label>
                                    <input name="duration" value={formData.duration || ''} onChange={handleChange} placeholder="مثال: 1h 30m" className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2" />
                                </div>
                            ) : (
                                <div className="hidden md:block"></div>
                            )}
                            
                            <div className="md:col-span-2">
                                <label className="block text-xs text-gray-400 mb-1">رابط البوستر (Poster)</label>
                                <input name="poster" value={formData.poster || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2" required/>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs text-gray-400 mb-1">رابط الخلفية (Backdrop)</label>
                                <input name="backdrop" value={formData.backdrop || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2" required/>
                                
                                {/* Mobile Crop Toggle & Slider */}
                                <div className="bg-gray-700/50 rounded-lg p-3 mt-3 border border-gray-600">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            <ToggleSwitch
                                                checked={formData.enableMobileCrop || false}
                                                onChange={(val) => setFormData(prev => ({ ...prev, enableMobileCrop: val }))}
                                                label="تفعيل قص الصورة للموبايل"
                                                className="scale-90 origin-right"
                                            />
                                        </div>
                                        {formData.enableMobileCrop && (
                                            <span className="text-xs font-mono bg-[#00A7F8] text-black px-2 py-0.5 rounded">
                                                {formData.mobileCropPosition || 30}%
                                            </span>
                                        )}
                                    </div>
                                    
                                    <p className="text-[10px] text-gray-400 mb-2">
                                        عند التفعيل، يمكنك تحديد نقطة التركيز (Focus) لإظهار الأشخاص على الموبايل.
                                    </p>

                                    {formData.enableMobileCrop && (
                                        <div className="flex items-center gap-3 mt-2">
                                            <span className="text-[10px] text-gray-400 whitespace-nowrap">يسار (0%)</span>
                                            <input 
                                                type="range" 
                                                min="0" 
                                                max="100" 
                                                step="5"
                                                value={formData.mobileCropPosition || 30}
                                                onChange={(e) => setFormData(prev => ({...prev, mobileCropPosition: parseInt(e.target.value)}))}
                                                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-[#00A7F8]"
                                            />
                                            <span className="text-[10px] text-gray-400 whitespace-nowrap">يمين (100%)</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-xs text-gray-400 mb-1">القصة (الوصف)</label>
                                <textarea name="description" value={formData.description || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2 h-24" />
                            </div>

                             {/* Cast */}
                            <div className="md:col-span-2">
                                <label className="block text-xs text-gray-400 mb-1">طاقم العمل (الأسماء مفصولة بفاصلة)</label>
                                <input
                                    name="cast"
                                    value={formData.cast ? formData.cast.join(',') : ''}
                                    onChange={(e) => setFormData(prev => ({...prev, cast: e.target.value.split(',')}))}
                                    placeholder="مثال: أحمد عز, كريم عبد العزيز, هند صبري"
                                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2"
                                />
                            </div>
                            
                            {/* Rating & Age (Optional Row) */}
                            <div>
                                <label className="block text-xs text-gray-400 mb-1">التقييم (0-5)</label>
                                <input name="rating" type="number" step="0.1" min="0" max="5" value={formData.rating || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2" />
                            </div>
                             <div>
                                <label className="block text-xs text-gray-400 mb-1">التصنيف العمري (مثال: 16+)</label>
                                <input name="ageRating" value={formData.ageRating || ''} onChange={handleChange} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-2" />
                            </div>
                        </div>

                        {/* --- SECTION 3: CLASSIFICATION --- */}
                        <div className="bg-gray-700/30 p-4 rounded-xl mb-6 border border-gray-700 space-y-6">
                             <h3 className="text-lg font-semibold text-gray-200 border-b border-gray-600 pb-2 mb-4">التصنيف والجمهور</h3>
                             
                            {/* 1. Main Category */}
                            <div>
                                <label className="block text-base font-bold text-[#00FFB0] mb-3">التصنيف الرئيسي</label>
                                <div className="flex flex-wrap gap-3">
                                    {filteredCategories.map(cat => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => handleCategoryChange(cat)}
                                            className={`
                                                px-6 py-3 rounded-full text-base font-bold border transition-all flex items-center gap-2
                                                ${formData.categories.includes(cat) 
                                                    ? 'bg-gradient-to-r from-[#00A7F8] to-[#00FFB0] text-black border-transparent shadow-[0_0_15px_rgba(0,167,248,0.4)]' 
                                                    : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400'
                                                }
                                            `}
                                        >
                                            {formData.categories.includes(cat) && <CheckIcon className="w-5 h-5" />}
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 2. Genre */}
                            <div>
                                <label className="block text-base font-bold text-[#00FFB0] mb-3">النوع (Genre)</label>
                                <div className="flex flex-wrap gap-3">
                                    {genres.map(g => (
                                        <button
                                            key={g}
                                            type="button"
                                            onClick={() => handleGenreChange(g)}
                                            className={`
                                                px-6 py-3 rounded-full text-base font-bold border transition-all flex items-center gap-2
                                                ${formData.genres.includes(g) 
                                                    ? 'bg-gradient-to-r from-[#00A7F8] to-[#00FFB0] text-black border-transparent shadow-[0_0_15px_rgba(0,167,248,0.4)]' 
                                                    : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400'
                                                }
                                            `}
                                        >
                                            {formData.genres.includes(g) && <CheckIcon className="w-5 h-5" />}
                                            {g}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* 3. Visibility - Custom Selection Cards */}
                            <div>
                                <label className="block text-base font-bold text-[#00FFB0] mb-3">الفئة العمرية / الرؤية</label>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    {/* General */}
                                    <div 
                                        onClick={() => setFormData(prev => ({ ...prev, visibility: 'general' }))}
                                        className={`cursor-pointer relative flex flex-col items-center justify-center text-center gap-2 p-3 rounded-xl border transition-all duration-200 hover:scale-[1.02] ${
                                            formData.visibility === 'general' 
                                            ? 'bg-green-500/10 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]' 
                                            : 'bg-gray-800/50 border-gray-600 hover:border-gray-500 hover:bg-gray-700'
                                        }`}
                                    >
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${formData.visibility === 'general' ? 'bg-green-500 text-black' : 'bg-gray-700 text-gray-400'}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                                <path d="M4.5 6.375a4.125 4.125 0 118.25 0 4.125 4.125 0 01-8.25 0zM14.25 8.625a3.375 3.375 0 116.75 0 3.375 3.375 0 01-6.75 0zM1.5 19.125a7.125 7.125 0 0114.25 0v.003l-.001.119a.75.75 0 01-.363.63 13.067 13.067 0 01-6.761 1.873c-2.472 0-4.786-.684-6.76-1.873a.75.75 0 01-.364-.63l-.001-.122zM17.25 19.128l-.001.144a2.25 2.25 0 01-.233.96 10.088 10.088 0 005.06-4.423 6.002 6.002 0 00-4.826-7.034c-.157 1.437-.629 2.78-1.335 3.964a6.696 6.696 0 011.336 6.389z" />
                                            </svg>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className={`font-bold text-sm mb-0.5 ${formData.visibility === 'general' ? 'text-green-400' : 'text-white'}`}>عام (General)</h4>
                                            <p className="text-[10px] text-gray-400 leading-snug">مناسب لجميع الفئات والمستخدمين.</p>
                                        </div>
                                    </div>

                                    {/* Adults */}
                                    <div 
                                        onClick={() => setFormData(prev => ({ ...prev, visibility: 'adults' }))}
                                        className={`cursor-pointer relative flex flex-col items-center justify-center text-center gap-2 p-3 rounded-xl border transition-all duration-200 hover:scale-[1.02] ${
                                            formData.visibility === 'adults' 
                                            ? 'bg-red-500/10 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]' 
                                            : 'bg-gray-800/50 border-gray-600 hover:border-gray-500 hover:bg-gray-700'
                                        }`}
                                    >
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${formData.visibility === 'adults' ? 'bg-red-500 text-white' : 'bg-gray-700 text-gray-400'}`}>
                                            <span className="font-black text-xs">18+</span>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className={`font-bold text-sm mb-0.5 ${formData.visibility === 'adults' ? 'text-red-400' : 'text-white'}`}>للبالغين فقط (Adults)</h4>
                                            <p className="text-[10px] text-gray-400 leading-snug">محتوى مقيد، لن يظهر في الملفات العادية.</p>
                                        </div>
                                    </div>

                                    {/* Kids */}
                                    <div 
                                        onClick={() => setFormData(prev => ({ ...prev, visibility: 'kids' }))}
                                        className={`cursor-pointer relative flex flex-col items-center justify-center text-center gap-2 p-3 rounded-xl border transition-all duration-200 hover:scale-[1.02] ${
                                            formData.visibility === 'kids' 
                                            ? 'bg-yellow-500/10 border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.2)]' 
                                            : 'bg-gray-800/50 border-gray-600 hover:border-gray-500 hover:bg-gray-700'
                                        }`}
                                    >
                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${formData.visibility === 'kids' ? 'bg-yellow-500 text-black' : 'bg-gray-700 text-gray-400'}`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
                                                <path fillRule="evenodd" d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm-2.625 6c-.54 0-.828.419-.936.634a19.6 19.6 0 00-.179.086 23.303 23.303 0 00-1.14 1.14h.001c-.281.331-.534.685-.754 1.057-.188.317.01.737.376.785.19.025.383-.007.565-.075.178-.067.343-.156.493-.265.231-.166.458-.338.68-.515.22-.177.438-.36.654-.546a1 1 0 011.272 0c.216.185.434.37.654.546.222.177.449.349.68.515.15.109.315.198.493.265.182.068.375.1.565.075.366-.048.564-.468.376-.785a7.947 7.947 0 00-.754-1.057h.001a23.306 23.306 0 00-1.14-1.14 19.597 19.597 0 00-.179-.086c-.108-.215-.396-.634-.936-.634zm-4.118 8.794c1.225 2.47 4.267 4.206 7.743 4.206s6.518-1.736 7.743-4.206a.75.75 0 10-1.346-.67c-1.003 2.017-3.54 3.376-6.397 3.376s-5.394-1.359-6.397-3.376a.75.75 0 00-1.346.67z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <div className="flex-1">
                                            <h4 className={`font-bold text-sm mb-0.5 ${formData.visibility === 'kids' ? 'text-yellow-400' : 'text-white'}`}>للأطفال فقط (Kids)</h4>
                                            <p className="text-[10px] text-gray-400 leading-snug">ملفات الأطفال فقط.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                        </div>

                        {/* --- SECTION 4: MANAGEMENT (Conditional) --- */}
                        <div className="bg-gray-700/30 p-4 rounded-xl border border-gray-700">
                            {formData.type === ContentType.Movie ? (
                                <>
                                    <h3 className="text-lg font-semibold text-gray-200 border-b border-gray-600 pb-2 mb-4">📂 إدارة سيرفرات الفيلم</h3>
                                    {formData.servers && formData.servers.length > 0 && (
                                        <div className="mb-4 grid grid-cols-1 gap-2">
                                            {formData.servers.map(s => (
                                                <div key={s.id} className="bg-gray-800 p-2 rounded flex justify-between items-center text-sm">
                                                    <span>{s.name} ({s.isActive ? 'نشط' : 'غير نشط'})</span>
                                                    <span className="text-xs text-gray-500 truncate max-w-[150px]">{s.url}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    <div className="flex gap-4">
                                        <button 
                                            type="button" 
                                            onClick={() => {
                                                // Use a fake episode object to reuse the ServerManagementModal
                                                setEditingServersForEpisode({ 
                                                    id: 0, 
                                                    title: formData.title || 'الفيلم', 
                                                    servers: formData.servers || [], 
                                                    thumbnail: '', duration: 0, progress: 0 
                                                });
                                                setIsManagingMovieServers(true);
                                            }}
                                            className="bg-[#00A7F8]/20 border border-[#00A7F8] text-[#00A7F8] hover:bg-[#00A7F8] hover:text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                                        >
                                            <span>⚙️ إدارة روابط المشاهدة والتحميل</span>
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                     <h3 className="text-lg font-semibold text-gray-200 border-b border-gray-600 pb-2 mb-4">📂 إدارة المواسم والحلقات</h3>
                                     
                                     <div className="space-y-4">
                                         {formData.seasons?.map((season, index) => (
                                             <div key={season.id} className="bg-gray-800/40 border border-gray-600/50 rounded-xl overflow-hidden transition-all hover:border-gray-500">
                                                 {/* Season Header */}
                                                 <div className="bg-gray-900/50 px-4 py-3 flex flex-col border-b border-gray-700">
                                                     <div className="flex justify-between items-center mb-2">
                                                         <div className="flex items-center gap-3">
                                                             <span className="bg-gray-700 text-xs font-bold px-2 py-1 rounded text-gray-300">S{season.seasonNumber}</span>
                                                             <input
                                                                value={season.title}
                                                                onChange={(e) => handleUpdateSeasonTitle(season.id, e.target.value)}
                                                                placeholder={`الموسم ${season.seasonNumber}`}
                                                                className="bg-transparent font-bold text-white focus:outline-none focus:border-b focus:border-[#00FFB0] transition-colors w-40 placeholder-gray-500"
                                                             />
                                                         </div>
                                                         <button 
                                                            type="button" 
                                                            onClick={() => handleDeleteSeason(season.id)} 
                                                            className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded-full transition-colors" 
                                                            title="حذف الموسم"
                                                         >
                                                             <CloseIcon className="w-5 h-5" />
                                                         </button>
                                                     </div>
                                                     
                                                     {/* New Season Images Inputs */}
                                                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1">
                                                        <div>
                                                            <label className="block text-[10px] text-gray-400 mb-1">بوستر الموسم (اختياري - صورة عمودية)</label>
                                                            <input
                                                                value={season.poster || ''}
                                                                onChange={(e) => handleUpdateSeasonImages(season.id, 'poster', e.target.value)}
                                                                className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-gray-300 focus:border-[#00FFB0] focus:outline-none"
                                                                placeholder="رابط صورة البوستر"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-[10px] text-gray-400 mb-1">خلفية الموسم (اختياري - صورة أفقية)</label>
                                                            <input
                                                                value={season.backdrop || ''}
                                                                onChange={(e) => handleUpdateSeasonImages(season.id, 'backdrop', e.target.value)}
                                                                className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-gray-300 focus:border-[#00FFB0] focus:outline-none"
                                                                placeholder="رابط صورة الخلفية"
                                                            />
                                                        </div>
                                                     </div>
                                                 </div>
                                                 
                                                 {/* Episodes List */}
                                                 <div className="p-3">
                                                     <div className="space-y-2">
                                                         {season.episodes.length === 0 && (
                                                            <p className="text-center text-gray-500 text-xs py-4 border border-dashed border-gray-700 rounded-lg">
                                                                لا توجد حلقات في هذا الموسم. اضغط "إضافة حلقة" للبدء.
                                                            </p>
                                                         )}
                                                         {season.episodes.map((episode, epIndex) => (
                                                             <div key={episode.id} className="flex items-center gap-3 bg-black/20 p-2.5 rounded-lg border border-transparent hover:border-gray-600/50 transition-all group">
                                                                 {/* Ep Number */}
                                                                 <span className="text-gray-500 font-mono text-xs w-6 text-center opacity-70">{epIndex + 1}</span>

                                                                 {/* Title Input */}
                                                                 <input 
                                                                    value={episode.title} 
                                                                    placeholder={`عنوان الحلقة ${epIndex + 1}`}
                                                                    onChange={(e) => handleUpdateEpisodeTitle(season.id, episode.id, e.target.value)}
                                                                    className="bg-transparent text-sm text-gray-200 placeholder-gray-600 focus:outline-none flex-grow"
                                                                 />

                                                                 {/* Server Button */}
                                                                 <button 
                                                                    type="button" 
                                                                    onClick={() => setEditingServersForEpisode(episode)}
                                                                    className={`
                                                                        flex items-center gap-2 px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold transition-colors whitespace-nowrap
                                                                        ${episode.servers && episode.servers.some(s=>s.url) 
                                                                            ? 'bg-green-500/10 text-green-400 border border-green-500/30 hover:bg-green-500/20' 
                                                                            : 'bg-gray-700 text-gray-400 border border-gray-600 hover:bg-gray-600 hover:text-white'}
                                                                    `}
                                                                 >
                                                                    <span>{episode.servers && episode.servers.some(s=>s.url) ? 'الروابط جاهزة' : 'إضافة روابط'}</span>
                                                                 </button>

                                                                 {/* Delete Ep */}
                                                                 <button type="button" onClick={() => handleDeleteEpisode(season.id, episode.id)} className="text-gray-600 hover:text-red-400 transition-colors p-1">
                                                                     <CloseIcon className="w-4 h-4"/>
                                                                 </button>
                                                             </div>
                                                         ))}
                                                     </div>
                                                     
                                                     {/* Add Episode Button */}
                                                     <button 
                                                        type="button" 
                                                        onClick={() => handleAddEpisode(season.id)} 
                                                        className="mt-3 w-full py-2 flex items-center justify-center gap-2 text-xs font-bold text-gray-400 bg-gray-800/50 hover:bg-gray-700 hover:text-[#00A7F8] rounded-lg transition-colors border border-dashed border-gray-700 hover:border-[#00A7F8]/50"
                                                     >
                                                         <PlusIcon className="w-4 h-4" /> إضافة حلقة
                                                     </button>
                                                 </div>
                                             </div>
                                         ))}

                                         <button type="button" onClick={handleAddSeason} className="w-full py-4 border-2 border-dashed border-gray-600 rounded-xl text-gray-400 hover:border-[#00FFB0] hover:text-[#00FFB0] transition-all font-bold flex items-center justify-center gap-2">
                                             <PlusIcon className="w-5 h-5" /> إضافة موسم جديد
                                         </button>
                                     </div>
                                </>
                            )}
                        </div>

                        {/* --- FOOTER ACTIONS --- */}
                        <div className="flex justify-end gap-4 pt-6 border-t border-gray-700 mt-6">
                            <button type="button" onClick={onClose} className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors">إلغاء</button>
                            <button type="submit" className="bg-gradient-to-r from-[#00A7F8] to-[#00FFB0] text-black font-bold py-3 px-8 rounded-lg hover:bg-white transition-colors shadow-lg transform hover:scale-105">حفظ المحتوى</button>
                        </div>

                    </form>
                </div>
            </div>

            {/* Nested Modal for Server Management */}
            {editingServersForEpisode && (
                <ServerManagementModal 
                    episode={editingServersForEpisode} 
                    onClose={() => {
                         setEditingServersForEpisode(null);
                         setIsManagingMovieServers(false);
                    }}
                    onSave={(servers) => {
                        if (isManagingMovieServers) {
                            handleUpdateMovieServers(servers);
                        } else {
                            handleUpdateEpisodeServers(servers);
                        }
                    }}
                />
            )}
        </>
    );
};

export default ContentEditModal;
