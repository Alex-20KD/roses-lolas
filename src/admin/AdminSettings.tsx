import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
  AlertCircle,
  CreditCard,
  KeyRound,
  Loader2,
  MessageCircle,
  Save,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import type { Settings, SettingsTextField } from '../lib/types';
import { errorMessage, type ActionFn, type ChangePassFn } from './shared';

interface AdminSettingsProps {
  settings: Settings;
  email: string;
  action: ActionFn;
  changePass: ChangePassFn;
  onSettingsSaved: (settings: Settings) => void;
}

type SettingsErrors = Partial<Record<SettingsTextField | 'payment_methods', string>>;

const SETTINGS_FIELDS: SettingsTextField[] = [
  'shop_name',
  'tagline',
  'announcement',
  'hero_title',
  'hero_subtitle',
  'whatsapp',
  'whatsapp_display',
  'whatsapp_secondary',
  'whatsapp_secondary_display',
  'instagram',
  'location',
  'delivery_note',
  'checkout_note',
];

function Field({
  id,
  label,
  hint,
  error,
  className = '',
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label-rl">
        {label}
      </label>
      {children}
      {error ? (
        <p className="field-error">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

function ErrorBox({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-2xl border border-[#f3c4d0] bg-[#fdecef] px-4 py-3 text-sm leading-relaxed text-[#9b1c3a]"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export default function AdminSettings({
  settings,
  email,
  action,
  changePass,
  onSettingsSaved,
}: AdminSettingsProps) {
  const { toast } = useToast();

  const [form, setForm] = useState<Settings>(settings);
  const [payText, setPayText] = useState(settings.payment_methods.join('\n'));
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passError, setPassError] = useState<string | null>(null);
  const [passBusy, setPassBusy] = useState(false);

  useEffect(() => {
    setForm(settings);
    setPayText(settings.payment_methods.join('\n'));
  }, [settings]);

  const payList = useMemo(
    () =>
      payText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [payText],
  );

  const dirty = useMemo(() => {
    for (const key of SETTINGS_FIELDS) {
      if (form[key] !== settings[key]) return true;
    }
    if (payList.length !== settings.payment_methods.length) return true;
    return payList.some((method, index) => method !== settings.payment_methods[index]);
  }, [form, payList, settings]);

  const setField = (key: SettingsTextField, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    const found: SettingsErrors = {};
    if (form.shop_name.trim().length < 2) {
      found.shop_name = 'Escribe el nombre de la tienda.';
    }
    if (form.whatsapp.replace(/\D/g, '').length < 9) {
      found.whatsapp = 'Escribe el número con código de país, solo números. Ej.: 593961083000.';
    }
    if (form.whatsapp_secondary.trim() && form.whatsapp_secondary.replace(/\D/g, '').length < 9) {
      found.whatsapp_secondary = 'Revisa el número alterno o déjalo vacío.';
    }
    if (payList.length > 10) {
      found.payment_methods = 'Puedes agregar hasta 10 formas de pago.';
    }

    if (Object.keys(found).length > 0) {
      setErrors(found);
      setSaveError(null);
      const firstKey = Object.keys(found)[0];
      document.getElementById(`settings-${firstKey}`)?.focus();
      return;
    }

    setSaving(true);
    setSaveError(null);
    setErrors({});
    try {
      const payload: Settings = { ...form, payment_methods: payList };
      const res = await action('save_settings', { settings: payload });
      onSettingsSaved(res.settings as Settings);
      toast('Ajustes guardados');
    } catch (err) {
      setSaveError(errorMessage(err, 'No pudimos guardar los ajustes. Inténtalo de nuevo.'));
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (passBusy) return;
    if (!curPass) {
      setPassError('Escribe tu contraseña actual.');
      document.getElementById('pass-current')?.focus();
      return;
    }
    if (newPass.length < 8) {
      setPassError('La nueva contraseña debe tener al menos 8 caracteres.');
      document.getElementById('pass-new')?.focus();
      return;
    }
    if (newPass !== confirmPass) {
      setPassError('Las contraseñas nuevas no coinciden.');
      document.getElementById('pass-confirm')?.focus();
      return;
    }

    setPassBusy(true);
    setPassError(null);
    try {
      await changePass(curPass, newPass);
      setCurPass('');
      setNewPass('');
      setConfirmPass('');
      toast('Contraseña actualizada');
    } catch (err) {
      setPassError(errorMessage(err, 'No pudimos cambiar tu contraseña.'));
    } finally {
      setPassBusy(false);
    }
  };

  const inputClass = (key: SettingsTextField) =>
    `input-rl ${errors[key] ? 'input-error' : ''}`;

  return (
    <section>
      {/* Encabezado */}
      <div>
        <p className="font-script text-2xl leading-none text-brand">Configuración</p>
        <h1 className="mt-1 font-display text-3xl leading-tight font-semibold text-wine sm:text-4xl">
          Ajustes de la tienda
        </h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
          Personaliza los textos, tus números de contacto y las formas de pago. Los cambios se ven
          de inmediato en la tienda.
        </p>
      </div>

      <form id="settings-form" onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {/* Información de la tienda */}
        <div className="rounded-[26px] border border-line/80 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(109,22,51,0.45)] sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
              <Store className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 className="font-display text-2xl leading-none font-semibold text-wine">
                Información de la tienda
              </h2>
              <p className="mt-1 text-xs text-muted">Textos que se muestran en la página de inicio.</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="settings-shop_name" label="Nombre de la tienda" error={errors.shop_name}>
                <input
                  id="settings-shop_name"
                  type="text"
                  value={form.shop_name}
                  onChange={(event) => setField('shop_name', event.target.value)}
                  maxLength={80}
                  aria-invalid={Boolean(errors.shop_name)}
                  className={inputClass('shop_name')}
                />
              </Field>
              <Field
                id="settings-tagline"
                label="Frase corta (script)"
                hint="Aparece en la portada junto al título."
              >
                <input
                  id="settings-tagline"
                  type="text"
                  value={form.tagline}
                  onChange={(event) => setField('tagline', event.target.value)}
                  maxLength={60}
                  placeholder="Flores y detalles"
                  className={inputClass('tagline')}
                />
              </Field>
            </div>

            <Field
              id="settings-announcement"
              label="Anuncio superior"
              hint="Franja vino en la parte superior de la web. Déjalo vacío para ocultarla."
            >
              <input
                id="settings-announcement"
                type="text"
                value={form.announcement}
                onChange={(event) => setField('announcement', event.target.value)}
                maxLength={300}
                placeholder="Ej.: Pedidos por WhatsApp · Delivery coordinado en Manta"
                className={inputClass('announcement')}
              />
            </Field>

            <Field
              id="settings-hero_title"
              label="Título principal de la portada"
              hint="Las dos últimas palabras se resaltan en rosa e itálica."
            >
              <input
                id="settings-hero_title"
                type="text"
                value={form.hero_title}
                onChange={(event) => setField('hero_title', event.target.value)}
                maxLength={120}
                placeholder="Flores y detalles que enamoran"
                className={inputClass('hero_title')}
              />
            </Field>

            <Field id="settings-hero_subtitle" label="Subtítulo de la portada">
              <textarea
                id="settings-hero_subtitle"
                rows={3}
                value={form.hero_subtitle}
                onChange={(event) => setField('hero_subtitle', event.target.value)}
                maxLength={600}
                className={`${inputClass('hero_subtitle')} resize-y leading-relaxed`}
              />
            </Field>

            <Field
              id="settings-location"
              label="Ubicación y retiro en tienda"
              hint="Se muestra en «Pagos y entregas», en la tarjeta de retiro."
            >
              <textarea
                id="settings-location"
                rows={3}
                value={form.location}
                onChange={(event) => setField('location', event.target.value)}
                maxLength={600}
                className={`${inputClass('location')} resize-y leading-relaxed`}
              />
            </Field>

            <Field
              id="settings-delivery_note"
              label="Nota de delivery"
              hint="Se muestra en «Pagos y entregas», en la tarjeta de entrega."
            >
              <textarea
                id="settings-delivery_note"
                rows={3}
                value={form.delivery_note}
                onChange={(event) => setField('delivery_note', event.target.value)}
                maxLength={600}
                className={`${inputClass('delivery_note')} resize-y leading-relaxed`}
              />
            </Field>

            <Field
              id="settings-checkout_note"
              label="Nota en el resumen del pedido"
              hint="Aparece en el checkout, junto al resumen, antes de enviar el pedido por WhatsApp."
            >
              <textarea
                id="settings-checkout_note"
                rows={2}
                value={form.checkout_note}
                onChange={(event) => setField('checkout_note', event.target.value)}
                maxLength={600}
                className={`${inputClass('checkout_note')} resize-y leading-relaxed`}
              />
            </Field>
          </div>
        </div>

        {/* Contacto */}
        <div className="rounded-[26px] border border-line/80 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(109,22,51,0.45)] sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
              <MessageCircle className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 className="font-display text-2xl leading-none font-semibold text-wine">
                Contacto y redes
              </h2>
              <p className="mt-1 text-xs text-muted">
                A estos números llegan los pedidos y consultas de tus clientas.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="settings-whatsapp"
                label="WhatsApp principal (solo números) *"
                hint="Con código de país, sin + ni espacios. Ej.: 593961083000."
                error={errors.whatsapp}
              >
                <input
                  id="settings-whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={form.whatsapp}
                  onChange={(event) => setField('whatsapp', event.target.value)}
                  maxLength={20}
                  placeholder="593961083000"
                  aria-invalid={Boolean(errors.whatsapp)}
                  className={inputClass('whatsapp')}
                />
              </Field>
              <Field
                id="settings-whatsapp_display"
                label="WhatsApp principal (como se ve)"
                hint="Se muestra en la web y en el mensaje del pedido."
              >
                <input
                  id="settings-whatsapp_display"
                  type="text"
                  value={form.whatsapp_display}
                  onChange={(event) => setField('whatsapp_display', event.target.value)}
                  maxLength={30}
                  placeholder="+593 96 108 3000"
                  className={inputClass('whatsapp_display')}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="settings-whatsapp_secondary"
                label="WhatsApp alterno (opcional)"
                hint="Déjalo vacío si solo usas un número."
                error={errors.whatsapp_secondary}
              >
                <input
                  id="settings-whatsapp_secondary"
                  type="tel"
                  inputMode="tel"
                  value={form.whatsapp_secondary}
                  onChange={(event) => setField('whatsapp_secondary', event.target.value)}
                  maxLength={20}
                  placeholder="593963924026"
                  aria-invalid={Boolean(errors.whatsapp_secondary)}
                  className={inputClass('whatsapp_secondary')}
                />
              </Field>
              <Field id="settings-whatsapp_secondary_display" label="WhatsApp alterno (como se ve)">
                <input
                  id="settings-whatsapp_secondary_display"
                  type="text"
                  value={form.whatsapp_secondary_display}
                  onChange={(event) => setField('whatsapp_secondary_display', event.target.value)}
                  maxLength={30}
                  placeholder="+593 96 392 4026"
                  className={inputClass('whatsapp_secondary_display')}
                />
              </Field>
            </div>

            <Field
              id="settings-instagram"
              label="Usuario de Instagram"
              hint="Solo el usuario, sin @. Déjalo vacío si no quieres mostrar Instagram."
            >
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-muted">
                  @
                </span>
                <input
                  id="settings-instagram"
                  type="text"
                  value={form.instagram}
                  onChange={(event) => setField('instagram', event.target.value)}
                  maxLength={60}
                  placeholder="roseslolas"
                  className={`${inputClass('instagram')} pl-8`}
                />
              </div>
            </Field>
          </div>
        </div>

        {/* Formas de pago */}
        <div className="rounded-[26px] border border-line/80 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(109,22,51,0.45)] sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
              <CreditCard className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 className="font-display text-2xl leading-none font-semibold text-wine">
                Formas de pago
              </h2>
              <p className="mt-1 text-xs text-muted">
                Se muestran en la sección «Pagos y entregas» de la portada.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <Field
              id="settings-payment_methods"
              label="Una forma de pago por línea"
              hint="Escribe cada opción en una línea distinta (máximo 10). Ej.: Efectivo, Transferencias, Payphone…"
              error={errors.payment_methods}
            >
              <textarea
                id="settings-payment_methods"
                rows={5}
                value={payText}
                onChange={(event) => {
                  setPayText(event.target.value);
                  if (errors.payment_methods) {
                    setErrors((prev) => {
                      const next = { ...prev };
                      delete next.payment_methods;
                      return next;
                    });
                  }
                }}
                placeholder={'Transferencias\nEfectivo\nPayphone'}
                aria-invalid={Boolean(errors.payment_methods)}
                className={`input-rl resize-y leading-relaxed ${
                  errors.payment_methods ? 'input-error' : ''
                }`}
              />
            </Field>
          </div>
        </div>

        {saveError && <ErrorBox message={saveError} />}

        {/* Barra de guardado */}
        <div className="sticky bottom-[84px] z-20 pt-1 lg:bottom-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-line bg-white/95 px-4 py-3 shadow-[0_20px_45px_-24px_rgba(109,22,51,0.55)] backdrop-blur sm:px-5">
            <p className={`text-sm ${dirty ? 'font-medium text-wine' : 'text-muted'}`}>
              {dirty ? 'Tienes cambios sin guardar.' : 'Tus ajustes están al día.'}
            </p>
            <button
              type="submit"
              disabled={saving || !dirty}
              className="btn-primary px-6 py-2.5"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </form>

      {/* Seguridad */}
      <div className="mt-5 rounded-[26px] border border-line/80 bg-white p-4 shadow-[0_18px_40px_-34px_rgba(109,22,51,0.45)] sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blush text-brand">
            <KeyRound className="h-[18px] w-[18px]" />
          </span>
          <div>
            <h2 className="font-display text-2xl leading-none font-semibold text-wine">
              Contraseña y seguridad
            </h2>
            <p className="mt-1 text-xs text-muted">
              Sesión iniciada como <span className="font-medium text-ink/75">{email}</span>
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="pass-current" className="label-rl">
                Contraseña actual
              </label>
              <input
                id="pass-current"
                type="password"
                autoComplete="current-password"
                value={curPass}
                onChange={(event) => {
                  setCurPass(event.target.value);
                  if (passError) setPassError(null);
                }}
                maxLength={100}
                placeholder="Tu contraseña actual"
                className="input-rl"
              />
            </div>
            <div>
              <label htmlFor="pass-new" className="label-rl">
                Nueva contraseña
              </label>
              <input
                id="pass-new"
                type="password"
                autoComplete="new-password"
                value={newPass}
                onChange={(event) => {
                  setNewPass(event.target.value);
                  if (passError) setPassError(null);
                }}
                maxLength={100}
                placeholder="Mínimo 8 caracteres"
                className="input-rl"
              />
            </div>
            <div>
              <label htmlFor="pass-confirm" className="label-rl">
                Repite la nueva contraseña
              </label>
              <input
                id="pass-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPass}
                onChange={(event) => {
                  setConfirmPass(event.target.value);
                  if (passError) setPassError(null);
                }}
                maxLength={100}
                placeholder="Escríbela de nuevo"
                className="input-rl"
              />
            </div>
          </div>

          {passError && <ErrorBox message={passError} />}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-1.5 text-xs leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              Usa al menos 8 caracteres. Al cambiarla, tu sesión actual sigue activa.
            </p>
            <button
              type="submit"
              disabled={passBusy}
              className="btn-outline shrink-0 px-5 py-2.5"
            >
              {passBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {passBusy ? 'Actualizando…' : 'Actualizar contraseña'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
