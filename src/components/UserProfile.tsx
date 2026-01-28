import React, { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Cropper from 'react-easy-crop';
import {
    User,
    Mail,
    Phone,
    Lock,
    Camera,
    Save,
    Loader2,
    CheckCircle2,
    AlertCircle,
    X,
    ZoomIn,
    ZoomOut,
    Info
} from 'lucide-react';

interface UserProfileProps {
    user: any;
    onUpdate: () => void;
}

const UserProfile: React.FC<UserProfileProps> = ({ user, onUpdate }) => {
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [currentUser, setCurrentUser] = useState<any>(null);

    // Form States
    const [fullName, setFullName] = useState(user.full_name || '');
    const [phone, setPhone] = useState(user.phone || '');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [avatarUrl, setAvatarUrl] = useState(user.avatar_url || user.photoUrl || '');

    // Crop States
    const [imageSrc, setImageSrc] = useState<string | null>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
    const [showCropModal, setShowCropModal] = useState(false);

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            setCurrentUser(user);
        });
    }, []);

    // Check if we are in "Monitoring Mode" (User viewed != Logged User)
    const isMonitoring = currentUser && currentUser.id !== user.id;

    const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels);
    }, []);

    const readFile = (file: File) => {
        return new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.addEventListener('load', () => resolve(reader.result as string), false);
            reader.readAsDataURL(file);
        });
    };

    const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files.length > 0) {
            const file = event.target.files[0];
            const imageDataUrl = await readFile(file);
            setImageSrc(imageDataUrl);
            setShowCropModal(true);
            // Reset input value to allow re-selecting same file
            event.target.value = '';
        }
    };

    const createImage = (url: string): Promise<HTMLImageElement> =>
        new Promise((resolve, reject) => {
            const image = new Image();
            image.addEventListener('load', () => resolve(image));
            image.addEventListener('error', (error) => reject(error));
            image.setAttribute('crossOrigin', 'anonymous');
            image.src = url;
        });

    const getCroppedImg = async (imageSrc: string, pixelCrop: any) => {
        const image = await createImage(imageSrc);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            return null;
        }

        canvas.width = pixelCrop.width;
        canvas.height = pixelCrop.height;

        ctx.drawImage(
            image,
            pixelCrop.x,
            pixelCrop.y,
            pixelCrop.width,
            pixelCrop.height,
            0,
            0,
            pixelCrop.width,
            pixelCrop.height
        );

        return new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) {
                    resolve(blob);
                } else {
                    reject(new Error('Canvas is empty'));
                }
            }, 'image/jpeg');
        });
    };

    const handleUploadCroppedImage = async () => {
        if (!imageSrc || !croppedAreaPixels) return;

        try {
            setLoading(true);
            const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);

            if (!croppedBlob) throw new Error("Falha ao cortar imagem");

            const fileName = `${user.id}-${Date.now()}.jpg`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, croppedBlob, {
                    contentType: 'image/jpeg',
                    upsert: true
                });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            setAvatarUrl(publicUrl);
            setShowCropModal(false);
            setImageSrc(null);
            setSuccess('Foto pronta! Clique em "Salvar Alterações" para confirmar.');
        } catch (error: any) {
            console.error(error);
            setError('Erro ao processar imagem: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setSuccess(null);

        try {
            const updates: any = {
                id: user.id,
                full_name: fullName,
                phone: phone,
                avatar_url: avatarUrl,
                updated_at: new Date().toISOString(),
            };

            const { error: profileError } = await supabase
                .from('users')
                .upsert(updates);

            if (profileError) throw profileError;

            // Password Update Logic
            if (password) {
                if (password !== confirmPassword) {
                    throw new Error("As senhas não coincidem.");
                }

                if (isMonitoring) {
                    // Admins cannot change other users' passwords via client SDK directly
                    // unless we use a specific RPC or Admin API call which requires Service Role
                    // For now, we'll throw a friendly error or skip it.
                    throw new Error("Por segurança, a senha só pode ser alterada pelo próprio usuário.");
                } else {
                    const { error: authError } = await supabase.auth.updateUser({
                        password: password
                    });
                    if (authError) throw authError;
                }
            }

            // Sync auth metadata only if self
            if (!isMonitoring) {
                await supabase.auth.updateUser({
                    data: { full_name: fullName, avatar_url: avatarUrl }
                });
            }

            setSuccess(isMonitoring ? 'Dados do usuário atualizados (senha não alterada).' : 'Perfil atualizado com sucesso!');
            onUpdate();
            setPassword('');
            setConfirmPassword('');
        } catch (error: any) {
            console.error('Error updating profile:', error);
            setError(error.message || 'Erro ao atualizar perfil.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto animate-fade-in space-y-8">
            <div className="text-center space-y-1 md:space-y-2">
                <h2 className="text-xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">Meu Perfil</h2>
                <p className="text-xs md:text-base text-slate-500 dark:text-slate-400 font-medium">Gerencie suas informações pessoais.</p>
                {isMonitoring && (
                    <div className="inline-flex items-center gap-2 px-4 py-1 bg-blue-500 text-white rounded-full text-xs font-bold uppercase tracking-widest mt-2">
                        <Info size={14} /> Modo de Edição Admin
                    </div>
                )}
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl md:rounded-[2.5rem] p-4 md:p-8 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

                <form onSubmit={handleSubmit} className="space-y-4 md:space-y-8 relative z-10">
                    {/* Avatar Section */}
                    <div className="flex flex-col items-center gap-2 md:gap-4">
                        <div className="relative group cursor-pointer">
                            <div className="w-20 h-20 md:w-32 md:h-32 rounded-full border-4 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 overflow-hidden shadow-xl">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-2xl md:text-4xl font-black text-slate-300 dark:text-slate-600">
                                        {fullName.charAt(0) || user.email.charAt(0)}
                                    </div>
                                )}
                            </div>
                            <div
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Camera className="text-white" size={20} />
                            </div>
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="image/*"
                                onChange={handleFileSelect}
                            />
                        </div>
                        <p className="text-[9px] md:text-xs font-bold text-slate-400 uppercase tracking-widest">Clique para alterar foto</p>
                    </div>

                    {/* Inputs */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Nome Completo</label>
                            <div className="relative group">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl outline-none font-bold text-slate-700 dark:text-slate-200 focus:border-blue-500 transition-colors" placeholder="Seu nome" />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Celular / WhatsApp</label>
                            <div className="relative group">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl outline-none font-bold text-slate-700 dark:text-slate-200 focus:border-blue-500 transition-colors" placeholder="(00) 00000-0000" />
                            </div>
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">E-mail (Não alterável)</label>
                            <div className="relative group opacity-60">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input type="email" value={user.email} disabled className="w-full pl-12 pr-4 py-3 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none font-bold text-slate-500 cursor-not-allowed" />
                            </div>
                        </div>

                        <div className="md:col-span-2 border-t border-slate-100 dark:border-slate-800 my-4"></div>

                        <div className={isMonitoring ? "opacity-50 pointer-events-none md:col-span-2 space-y-4" : "md:col-span-2 space-y-4"}>
                            {isMonitoring && <p className="text-center text-xs text-red-400 font-bold">Alteração de senha desabilitada no modo admin</p>}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Nova Senha</label>
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                                        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl outline-none font-bold text-slate-700 dark:text-slate-200 focus:border-blue-500 transition-colors" placeholder="Deixe em branco para manter" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Confirmar Senha</label>
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
                                        <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-xl outline-none font-bold text-slate-700 dark:text-slate-200 focus:border-blue-500 transition-colors" placeholder="Confirme a nova senha" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 rounded-xl border border-red-100 dark:border-red-900/50 animate-in fade-in slide-in-from-top-2">
                            <AlertCircle size={20} />
                            <p className="text-sm font-bold">{error}</p>
                        </div>
                    )}
                    {success && (
                        <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-xl border border-emerald-100 dark:border-emerald-900/50 animate-in fade-in slide-in-from-top-2">
                            <CheckCircle2 size={20} />
                            <p className="text-sm font-bold">{success}</p>
                        </div>
                    )}

                    <button type="submit" disabled={loading} className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl shadow-lg shadow-blue-600/20 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:active:scale-100">
                        {loading ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                        SALVAR ALTERAÇÕES
                    </button>
                </form>
            </div>

            {/* CROP MODAL */}
            {showCropModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                            <h3 className="font-black text-slate-900 dark:text-white">Ajustar Foto</h3>
                            <button onClick={() => setShowCropModal(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white"><X size={20} /></button>
                        </div>
                        <div className="relative w-full h-80 bg-slate-950">
                            <Cropper
                                image={imageSrc!}
                                crop={crop}
                                zoom={zoom}
                                aspect={1}
                                onCropChange={setCrop}
                                onCropComplete={onCropComplete}
                                onZoomChange={setZoom}
                                showGrid={false}
                                cropShape="round"
                            />
                        </div>
                        <div className="p-6 space-y-6">
                            <div className="flex items-center gap-4">
                                <ZoomOut size={16} className="text-slate-400" />
                                <input
                                    type="range"
                                    value={zoom}
                                    min={1}
                                    max={3}
                                    step={0.1}
                                    onChange={(e) => setZoom(Number(e.target.value))}
                                    className="w-full h-1 bg-slate-200 dark:bg-slate-700 rounded-full appearance-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-blue-600 [&::-webkit-slider-thumb]:rounded-full cursor-pointer"
                                />
                                <ZoomIn size={16} className="text-slate-400" />
                            </div>
                            <button
                                onClick={handleUploadCroppedImage}
                                disabled={loading}
                                type="button"
                                className="w-full py-3 bg-blue-600 text-white font-black rounded-xl hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                            >
                                {loading ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                                Confirmar Recorte
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserProfile;
