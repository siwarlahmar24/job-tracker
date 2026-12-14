import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { uploadCvFile, removeCvFile } from './candidaturesSlice';

const AVATAR_BUCKET = 'avatars';

const isDemoSession = () =>
  sessionStorage.getItem('job-tracker-demo-mode') === 'true';

async function uploadAvatarFile(userId, file) {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${userId}/${Date.now()}_${safeName}`;
  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
  if (error) {
    throw new Error(
      `Échec de l’upload de la photo (${error.message}). Vérifiez que supabase/migration_documents_avatar.sql a été exécuté.`
    );
  }
  return filePath;
}

async function removeAvatarFile(avatarPath) {
  if (!avatarPath || !supabase) return;
  await supabase.storage.from(AVATAR_BUCKET).remove([avatarPath]);
}

async function getAvatarSignedUrl(avatarPath) {
  if (!avatarPath || !supabase || isDemoSession()) return null;
  const { data, error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(avatarPath, 3600);
  if (error) return null;
  return data.signedUrl;
}

const DEMO_PROFILE = {
  id: 'demo-user',
  full_name: 'Siwar (Mode Démo)',
  portfolio_url: 'https://portfolio-demo.vercel.app',
  linkedin_url: 'https://linkedin.com/in/demo-profile',
  github_url: 'https://github.com/demo-profile',
  default_cv_path: null,
  default_cv_name: 'CV_React_Frontend_2026.pdf',
  avatar_path: null,
  avatar_url: null,
  weekly_goal: 5,
  email_reminders: true,
};

const EMPTY_PROFILE = {
  full_name: '',
  portfolio_url: '',
  linkedin_url: '',
  github_url: '',
  default_cv_path: null,
  default_cv_name: null,
  avatar_path: null,
  avatar_url: null,
  weekly_goal: 5,
  email_reminders: true,
};

export const fetchProfile = createAsyncThunk(
  'profile/fetch',
  async (_, { rejectWithValue }) => {
    if (isDemoSession()) return DEMO_PROFILE;
    if (!isSupabaseConfigured || !supabase) return EMPTY_PROFILE;

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return rejectWithValue('Non connecté.');

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error) return rejectWithValue(error.message);
    if (!data) return { ...EMPTY_PROFILE, id: user.id };

    const avatar_url = data.avatar_path
      ? await getAvatarSignedUrl(data.avatar_path)
      : null;

    return { ...data, avatar_url };
  }
);

export const saveProfile = createAsyncThunk(
  'profile/save',
  async (
    {
      fields,
      cvFile,
      removeExistingCv,
      oldCvPath,
      avatarFile,
      removeExistingAvatar,
      oldAvatarPath,
    },
    { rejectWithValue }
  ) => {
    const sanitized = {
      full_name: fields.full_name?.trim() || null,
      portfolio_url: fields.portfolio_url?.trim() || null,
      linkedin_url: fields.linkedin_url?.trim() || null,
      github_url: fields.github_url?.trim() || null,
      weekly_goal: Math.max(1, Math.min(100, Number(fields.weekly_goal) || 5)),
      email_reminders: Boolean(fields.email_reminders),
    };

    if (isDemoSession()) {
      const next = {
        ...DEMO_PROFILE,
        ...sanitized,
      };
      if (cvFile) {
        next.default_cv_name = cvFile.name;
        next.default_cv_path = null;
      } else if (removeExistingCv) {
        next.default_cv_name = null;
        next.default_cv_path = null;
      }
      if (avatarFile) {
        next.avatar_url = URL.createObjectURL(avatarFile);
      } else if (removeExistingAvatar) {
        next.avatar_url = null;
      }
      return next;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return rejectWithValue('Utilisateur non connecté.');

    const row = { id: user.id, ...sanitized };

    if (cvFile) {
      try {
        const cvMeta = await uploadCvFile(user.id, cvFile);
        row.default_cv_path = cvMeta.cv_path;
        row.default_cv_name = cvMeta.cv_name;
        if (oldCvPath) await removeCvFile(oldCvPath);
      } catch (err) {
        return rejectWithValue(err.message);
      }
    } else if (removeExistingCv) {
      if (oldCvPath) await removeCvFile(oldCvPath);
      row.default_cv_path = null;
      row.default_cv_name = null;
    }

    if (avatarFile) {
      try {
        const avatarPath = await uploadAvatarFile(user.id, avatarFile);
        row.avatar_path = avatarPath;
        if (oldAvatarPath) await removeAvatarFile(oldAvatarPath);
      } catch (err) {
        return rejectWithValue(err.message);
      }
    } else if (removeExistingAvatar) {
      if (oldAvatarPath) await removeAvatarFile(oldAvatarPath);
      row.avatar_path = null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single();

    if (error) return rejectWithValue(error.message);

    const avatar_url = data.avatar_path
      ? await getAvatarSignedUrl(data.avatar_path)
      : null;

    return { ...data, avatar_url };
  }
);

const profileSlice = createSlice({
  name: 'profile',
  initialState: {
    data: EMPTY_PROFILE,
    loading: false,
    hasLoaded: false,
    error: null,
  },
  reducers: {
    clearProfile(state) {
      state.data = EMPTY_PROFILE;
      state.hasLoaded = false;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.hasLoaded = true;
        state.data = { ...EMPTY_PROFILE, ...action.payload };
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.loading = false;
        state.hasLoaded = true;
        state.error = action.payload || null;
      })
      .addCase(saveProfile.fulfilled, (state, action) => {
        state.data = { ...EMPTY_PROFILE, ...action.payload };
        state.error = null;
      })
      .addCase(saveProfile.rejected, (state, action) => {
        state.error = action.payload || 'Erreur lors de la sauvegarde du profil.';
      });
  },
});

export const { clearProfile } = profileSlice.actions;

export const selectProfile = (state) => state.profile.data;
export const selectProfileLoaded = (state) => state.profile.hasLoaded;
export const selectProfileLoading = (state) => state.profile.loading;
export const selectProfileError = (state) => state.profile.error;

export default profileSlice.reducer;
