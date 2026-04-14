'use client';

import { useEffect, useState } from 'react';
import { useSettings } from '@/lib/useSettings';
import { t, PRESET_MODELS } from '@/lib/i18n';
import { OllamaModel } from '@/types';
import Navbar from '@/components/Navbar';

type ConnectionState = 'idle' | 'checking' | 'ok' | 'fail';

export default function SettingsPage() {
  const [settings, setSettings] = useSettings();
  const lang = settings.language;

  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [availableModels, setAvailableModels] = useState<OllamaModel[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = () => {
    setSettings(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const testConnection = async () => {
    setConnectionState('checking');
    try {
      const res = await fetch(`${form.ollamaUrl}/api/tags`, { signal: AbortSignal.timeout(5000) });
      setConnectionState(res.ok ? 'ok' : 'fail');
    } catch {
      setConnectionState('fail');
    }
  };

  const fetchModels = async () => {
    setLoadingModels(true);
    try {
      const res = await fetch(`${form.ollamaUrl}/api/tags`);
      const data = await res.json();
      setAvailableModels(data.models || []);
    } catch {
      setAvailableModels([]);
    } finally {
      setLoadingModels(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50" style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
      <Navbar lang={lang} />

      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">{t(lang, 'settings')}</h1>

        <div className="space-y-6">
          {/* Ollama Connection */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Ollama Connection</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t(lang, 'ollamaUrl')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={form.ollamaUrl}
                    onChange={(e) => setForm({ ...form, ollamaUrl: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-400 transition-colors"
                    placeholder="http://localhost:11434"
                    dir="ltr"
                  />
                  <button
                    onClick={testConnection}
                    disabled={connectionState === 'checking'}
                    className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    {connectionState === 'checking' ? t(lang, 'checkingConnection') : t(lang, 'testConnection')}
                  </button>
                </div>
                {connectionState === 'ok' && (
                  <p className="mt-2 text-sm text-green-600 flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    {t(lang, 'connected')}
                  </p>
                )}
                {connectionState === 'fail' && (
                  <p className="mt-2 text-sm text-red-600 flex items-center gap-1.5">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    {t(lang, 'disconnected')} — {t(lang, 'ollamaNotRunning')}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Model Selection */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">{t(lang, 'ollamaModel')}</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t(lang, 'selectModel')}
                </label>
                <select
                  value={form.model}
                  onChange={(e) => setForm({ ...form, model: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-400 transition-colors bg-white"
                  dir="ltr"
                >
                  <optgroup label="Preset Models">
                    {PRESET_MODELS.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </optgroup>
                  {availableModels.length > 0 && (
                    <optgroup label="Installed Models">
                      {availableModels
                        .filter((m) => !PRESET_MODELS.find((p) => p.value === m.name))
                        .map((m) => (
                          <option key={m.name} value={m.name}>{m.name}</option>
                        ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">{t(lang, 'availableModels')}</label>
                  <button
                    onClick={fetchModels}
                    disabled={loadingModels}
                    className="text-xs text-blue-600 hover:text-blue-700 disabled:opacity-50"
                  >
                    {loadingModels ? t(lang, 'loadingModels') : t(lang, 'refreshModels')}
                  </button>
                </div>
                {availableModels.length > 0 ? (
                  <div className="space-y-1.5">
                    {availableModels.map((m) => (
                      <button
                        key={m.name}
                        onClick={() => setForm({ ...form, model: m.name })}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm border transition-colors
                          ${form.model === m.name
                            ? 'border-blue-300 bg-blue-50 text-blue-700'
                            : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50 text-gray-700'
                          }`}
                        dir="ltr"
                      >
                        <span className="font-medium">{m.name}</span>
                        <span className="text-xs text-gray-400 ml-2">
                          {(m.size / 1e9).toFixed(1)} GB
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">
                    Click &quot;{t(lang, 'refreshModels')}&quot; to load installed models from Ollama.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Preferences */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="text-base font-semibold text-gray-800 mb-4">Preferences</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t(lang, 'chunkSize')}
                </label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={form.chunkSize}
                  onChange={(e) => setForm({ ...form, chunkSize: parseInt(e.target.value) || 20 })}
                  className="w-32 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-400 transition-colors"
                  dir="ltr"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Used when chapter headings cannot be detected automatically.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  {t(lang, 'language')}
                </label>
                <div className="flex gap-2">
                  {(['en', 'ar'] as const).map((l) => (
                    <button
                      key={l}
                      onClick={() => setForm({ ...form, language: l })}
                      className={`px-5 py-2 rounded-lg text-sm font-medium border transition-colors
                        ${form.language === l
                          ? 'border-blue-400 bg-blue-50 text-blue-700'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                      {l === 'en' ? 'English' : 'العربية'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Save button */}
          <button
            onClick={handleSave}
            className={`w-full py-3 rounded-xl font-medium transition-colors
              ${saved
                ? 'bg-green-500 text-white'
                : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
          >
            {saved ? `✓ ${t(lang, 'saved')}` : t(lang, 'save')}
          </button>
        </div>
      </main>
    </div>
  );
}
