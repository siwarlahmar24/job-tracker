import {
  createSlice,
  createAsyncThunk,
  createSelector,
} from '@reduxjs/toolkit';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { DEMO_CANDIDATURES } from '../constants/demoData';
import { needsFollowUp } from '../utils/helpers';

// ============================================================
// HELPERS SUPABASE STORAGE (Upload / Signed URL / Suppression CV)
// ============================================================

const CV_BUCKET = 'cvs';

export async function uploadCvFile(userId, file) {
  if (!file) return { cv_path: null, cv_name: null };

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const filePath = `${userId}/${Date.now()}_${safeName}`;

  const { error } = await supabase.storage
    .from(CV_BUCKET)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'application/pdf',
    });

  if (error) {
    throw new Error(
      `Échec de l’upload du CV (${error.message}). Vérifiez que supabase/migration_cv.sql a bien été exécuté.`
    );
  }

  return { cv_path: filePath, cv_name: file.name };
}

export async function getCvSignedUrl(cvPath) {
  if (!cvPath || !supabase) return null;
  const { data, error } = await supabase.storage
    .from(CV_BUCKET)
    .createSignedUrl(cvPath, 60); // Lien temporaire valide 60 secondes

  if (error) {
    throw new Error(`Impossible d’ouvrir le CV : ${error.message}`);
  }
  return data.signedUrl;
}

export async function removeCvFile(cvPath) {
  if (!cvPath || !supabase) return;
  await supabase.storage.from(CV_BUCKET).remove([cvPath]);
}

// ============================================================
// THUNKS ASYNCHRONES (Appels CRUD vers Supabase ou Mode Démo)
// ============================================================

const isDemoSession = () =>
  sessionStorage.getItem('job-tracker-demo-mode') === 'true';

export const fetchCandidatures = createAsyncThunk(
  'candidatures/fetchAll',
  async (_, { rejectWithValue }) => {
    if (isDemoSession()) {
      return DEMO_CANDIDATURES;
    }

    if (!isSupabaseConfigured || !supabase) {
      return rejectWithValue(
        'Supabase non configuré. Vérifiez votre fichier .env.'
      );
    }

    const { data, error } = await supabase
      .from('candidatures')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) return rejectWithValue(error.message);
    return data;
  }
);

export const addCandidature = createAsyncThunk(
  'candidatures/add',
  async (payload, { rejectWithValue }) => {
    const { cvFile, defaultCvPath, defaultCvName, ...fields } = payload;

    // Mode démo : ajout en mémoire locale uniquement
    if (isDemoSession()) {
      return {
        id: `demo-${Date.now()}`,
        user_id: 'demo-user',
        entreprise: fields.entreprise.trim(),
        poste: fields.poste.trim(),
        lien: fields.lien?.trim() || null,
        portfolio_url: fields.portfolio_url?.trim() || null,
        statut: fields.statut || 'Envoyé',
        date: fields.date || new Date().toISOString().split('T')[0],
        date_entretien: fields.date_entretien || null,
        notes: fields.notes?.trim() || null,
        cv_name: cvFile ? cvFile.name : defaultCvName || null,
        cv_path: null,
      };
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return rejectWithValue('Utilisateur non connecté.');
    }

    let cvMeta = { cv_path: null, cv_name: null };
    if (cvFile) {
      try {
        cvMeta = await uploadCvFile(user.id, cvFile);
      } catch (err) {
        return rejectWithValue(err.message);
      }
    } else if (defaultCvPath || defaultCvName) {
      // Réutilise le CV par défaut du profil (aucun ré-upload nécessaire !)
      cvMeta = {
        cv_path: defaultCvPath || null,
        cv_name: defaultCvName || null,
      };
    }

    const newRow = {
      user_id: user.id,
      entreprise: fields.entreprise.trim(),
      poste: fields.poste.trim(),
      lien: fields.lien?.trim() || null,
      portfolio_url: fields.portfolio_url?.trim() || null,
      statut: fields.statut || 'Envoyé',
      date: fields.date || new Date().toISOString().split('T')[0],
      date_entretien: fields.date_entretien || null,
      notes: fields.notes?.trim() || null,
      ...(cvMeta.cv_name || cvMeta.cv_path ? cvMeta : {}),
    };

    const { data, error } = await supabase
      .from('candidatures')
      .insert([newRow])
      .select()
      .single();

    if (error) {
      if (cvMeta.cv_path) await removeCvFile(cvMeta.cv_path);
      return rejectWithValue(error.message);
    }
    return data;
  }
);

export const updateCandidature = createAsyncThunk(
  'candidatures/update',
  async ({ id, changes, cvFile, removeExistingCv, oldCvPath }, { rejectWithValue }) => {
    const sanitized = { ...changes };
    if (typeof sanitized.entreprise === 'string') {
      sanitized.entreprise = sanitized.entreprise.trim();
    }
    if (typeof sanitized.poste === 'string') {
      sanitized.poste = sanitized.poste.trim();
    }
    if ('lien' in sanitized) {
      sanitized.lien = sanitized.lien?.trim() || null;
    }
    if ('portfolio_url' in sanitized) {
      sanitized.portfolio_url = sanitized.portfolio_url?.trim() || null;
    }
    if ('date_entretien' in sanitized) {
      sanitized.date_entretien = sanitized.date_entretien || null;
    }
    if ('notes' in sanitized) {
      sanitized.notes = sanitized.notes?.trim() || null;
    }

    // Mode démo : mise à jour locale
    if (isDemoSession()) {
      if (cvFile) {
        sanitized.cv_name = cvFile.name;
        sanitized.cv_path = null;
      } else if (removeExistingCv) {
        sanitized.cv_name = null;
        sanitized.cv_path = null;
      }
      return { id, changes: sanitized, isDemoPatch: true };
    }

    if (cvFile) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return rejectWithValue('Utilisateur non connecté.');
      try {
        const cvMeta = await uploadCvFile(user.id, cvFile);
        sanitized.cv_path = cvMeta.cv_path;
        sanitized.cv_name = cvMeta.cv_name;
        if (oldCvPath) await removeCvFile(oldCvPath);
      } catch (err) {
        return rejectWithValue(err.message);
      }
    } else if (removeExistingCv) {
      if (oldCvPath) await removeCvFile(oldCvPath);
      sanitized.cv_path = null;
      sanitized.cv_name = null;
    }

    const { data, error } = await supabase
      .from('candidatures')
      .update(sanitized)
      .eq('id', id)
      .select()
      .single();

    if (error) return rejectWithValue(error.message);
    return data;
  }
);

export const deleteCandidature = createAsyncThunk(
  'candidatures/delete',
  async (payload, { rejectWithValue }) => {
    const id = typeof payload === 'string' ? payload : payload.id;
    const cvPath = typeof payload === 'object' ? payload.cvPath : null;

    if (isDemoSession()) {
      return id;
    }

    if (cvPath) {
      await removeCvFile(cvPath);
    }

    const { error } = await supabase.from('candidatures').delete().eq('id', id);

    if (error) return rejectWithValue(error.message);
    return id;
  }
);

// ============================================================
// SLICE (État global : liste + filtres + statuts de chargement)
// ============================================================

const initialState = {
  items: [],
  filters: {
    search: '',
    statut: 'Tous',
  },
  loading: false,
  hasLoaded: false,
  error: null,
};

const candidaturesSlice = createSlice({
  name: 'candidatures',
  initialState,
  reducers: {
    setSearchFilter(state, action) {
      state.filters.search = action.payload;
    },
    setStatutFilter(state, action) {
      state.filters.statut = action.payload;
    },
    resetFilters(state) {
      state.filters.search = '';
      state.filters.statut = 'Tous';
    },
    clearCandidatures(state) {
      state.items = [];
      state.hasLoaded = false;
      state.error = null;
      state.loading = false;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchCandidatures.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCandidatures.fulfilled, (state, action) => {
        state.loading = false;
        state.hasLoaded = true;
        state.items = action.payload;
      })
      .addCase(fetchCandidatures.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Erreur lors du chargement.';
      })
      // Add
      .addCase(addCandidature.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(addCandidature.rejected, (state, action) => {
        state.error = action.payload || 'Erreur lors de l’ajout.';
      })
      // Update
      .addCase(updateCandidature.fulfilled, (state, action) => {
        if (action.payload?.isDemoPatch) {
          const index = state.items.findIndex((c) => c.id === action.payload.id);
          if (index !== -1) {
            state.items[index] = {
              ...state.items[index],
              ...action.payload.changes,
            };
          }
          return;
        }
        const index = state.items.findIndex((c) => c.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      .addCase(updateCandidature.rejected, (state, action) => {
        state.error = action.payload || 'Erreur lors de la mise à jour.';
      })
      // Delete
      .addCase(deleteCandidature.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c.id !== action.payload);
      })
      .addCase(deleteCandidature.rejected, (state, action) => {
        state.error = action.payload || 'Erreur lors de la suppression.';
      });
  },
});

export const {
  setSearchFilter,
  setStatutFilter,
  resetFilters,
  clearCandidatures,
  clearError,
} = candidaturesSlice.actions;

// ============================================================
// SÉLECTEURS MÉMOÏSÉS (Optimisation des re-renders)
// ============================================================

export const selectAllCandidatures = (state) => state.candidatures.items;
export const selectFilters = (state) => state.candidatures.filters;
export const selectLoading = (state) => state.candidatures.loading;
export const selectHasLoaded = (state) => state.candidatures.hasLoaded;
export const selectError = (state) => state.candidatures.error;

export const selectFilteredCandidatures = createSelector(
  [selectAllCandidatures, selectFilters],
  (items, filters) => {
    const query = filters.search.trim().toLowerCase();

    return items.filter((item) => {
      const matchStatut =
        filters.statut === 'Tous' || item.statut === filters.statut;
      const matchSearch =
        !query ||
        item.entreprise?.toLowerCase().includes(query) ||
        item.poste?.toLowerCase().includes(query);

      return matchStatut && matchSearch;
    });
  }
);

export const selectFollowUpCandidatures = createSelector(
  [selectAllCandidatures],
  (items) => items.filter((item) => needsFollowUp(item, 7))
);

export const selectCandidatureStats = createSelector(
  [selectAllCandidatures],
  (items) => {
    const stats = {
      total: items.length,
      aPostuler: 0,
      envoye: 0,
      entretien: 0,
      offre: 0,
      refus: 0,
    };

    for (const item of items) {
      switch (item.statut) {
        case 'À postuler':
          stats.aPostuler += 1;
          break;
        case 'Envoyé':
          stats.envoye += 1;
          break;
        case 'Entretien':
          stats.entretien += 1;
          break;
        case 'Offre':
          stats.offre += 1;
          break;
        case 'Refus':
          stats.refus += 1;
          break;
        default:
          break;
      }
    }

    const activeResponses = stats.entretien + stats.offre;
    const sentOrFurther =
      stats.envoye + stats.entretien + stats.offre + stats.refus;
    stats.tauxReponse =
      sentOrFurther > 0 ? Math.round((activeResponses / sentOrFurther) * 100) : 0;

    return stats;
  }
);

export default candidaturesSlice.reducer;
