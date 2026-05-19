import React, { useRef, useState } from 'react';
import { EntityType, CreatureSize } from '../../Types/Combat';
import CombatService from '../../Services/CombatService';
import { useToast } from '../UI/Toast';
import { compressImage, TOKEN_PROFILE } from '../../utils/imageCompression';

const AddEntityForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<EntityType>(EntityType.PLAYER);
  const [initiative, setInitiative] = useState(10);
  const [modelFile, setModelFile] = useState<File | null>(null);
  const [showModelUpload, setShowModelUpload] = useState(false);
  const [tokenDataUrl, setTokenDataUrl] = useState<string | null>(null);
  const [tokenFileName, setTokenFileName] = useState<string | null>(null);
  const [uploadingToken, setUploadingToken] = useState(false);
  const tokenInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleTokenChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingToken(true);
    try {
      const dataUrl = await compressImage(file, TOKEN_PROFILE);
      setTokenDataUrl(dataUrl);
      setTokenFileName(file.name);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Errore caricamento token';
      showToast(msg, 'error');
    } finally {
      setUploadingToken(false);
      if (tokenInputRef.current) tokenInputRef.current.value = '';
    }
  };

  const clearToken = () => {
    setTokenDataUrl(null);
    setTokenFileName(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && (file.name.endsWith('.glb') || file.name.endsWith('.gltf') || file.name.endsWith('.stl'))) {
      setModelFile(file);
    } else {
      showToast('Select a valid GLB, GLTF or STL file', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    let modelPath = undefined;
    if (modelFile) {
      modelPath = URL.createObjectURL(modelFile);
    }

    const randomOffset = () => (Math.random() - 0.5) * 10;
    const spawnX = randomOffset();
    const spawnZ = randomOffset();
    const gridX = Math.round(spawnX / 1.5);
    const gridZ = Math.round(spawnZ / 1.5);

    await CombatService.addEntity({
      name: name.trim(),
      type: type,
      size: CreatureSize.MEDIUM,
      stats: {
        maxHP: 25,
        currentHP: 25,
        armorClass: 12,
        initiative: initiative,
        speed: 30
      },
      position: { x: spawnX, z: spawnZ, gridX: gridX, gridZ: gridZ },
      isSelected: false,
      hasMoved: false,
      hasActed: false,
      conditions: [],
      modelPath: modelPath,
      tokenImageUrl: tokenDataUrl ?? undefined,
    });

    setName('');
    setModelFile(null);
    clearToken();
    onClose();
  };

  return (
    <div className="add-entity-form">
      <form onSubmit={handleSubmit}>
        <div className="form-row">
          <input
            type="text"
            placeholder="Entity Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoFocus
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as EntityType)}
          >
            <option value={EntityType.PLAYER}>Player</option>
            <option value={EntityType.ENEMY}>Enemy</option>
            <option value={EntityType.NPC}>NPC</option>
          </select>
          <input
            type="number"
            placeholder="Initiative"
            value={initiative}
            onChange={(e) => setInitiative(Number(e.target.value))}
            min="1"
            max="30"
            title="Initiative modifier (1-30)"
          />
        </div>

        {/* Token image upload (sprite billboard alternativo al cilindro) */}
        <div className="form-row token-upload">
          <input
            ref={tokenInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleTokenChange}
            style={{ display: 'none' }}
          />
          {tokenDataUrl ? (
            <div className="file-info" style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <img
                  src={tokenDataUrl}
                  alt="Token preview"
                  style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover' }}
                />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  🖼️ {tokenFileName}
                </span>
              </div>
              <button type="button" onClick={clearToken} className="btn btn-tiny">×</button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => tokenInputRef.current?.click()}
              className="btn btn-small btn-secondary"
              disabled={uploadingToken}
            >
              {uploadingToken ? '⌛ Compressione...' : '🖼️ Token immagine'}
            </button>
          )}
        </div>

        <div className="form-row">
          <button
            type="button"
            onClick={() => setShowModelUpload(!showModelUpload)}
            className="btn btn-small btn-secondary"
          >
            {showModelUpload ? '📁 Hide Model' : '🎨 Upload 3D Model'}
          </button>
        </div>

        {showModelUpload && (
          <div className="form-row model-upload">
            <input
              type="file"
              accept=".glb,.gltf,.stl"
              onChange={handleFileChange}
              className="file-input"
            />
            {modelFile && (
              <div className="file-info">
                <span>📎 {modelFile.name}</span>
                <button type="button" onClick={() => setModelFile(null)} className="btn btn-tiny">×</button>
              </div>
            )}
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">Add Entity</button>
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default AddEntityForm;
