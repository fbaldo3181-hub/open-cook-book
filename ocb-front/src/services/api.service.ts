import { getLocale } from "@/i18n"

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000') + '/api'

export interface Unit {
  id: number
  label: string
  slug: string
}

export interface RecipeIngredient {
  id: number
  quantity: number
  unit: Unit | null
  ingredient: { id: number; name: string }
}

export interface Step {
  id: number
  position: number
  text: string
}

export interface Photo {
  id: number
  url: string // format supposé : aucune photo dans l'exemple
}

export interface Recipe {
  id: number
  title: string
  preparationTime: number | null
  cookingTime: number | null
  difficulty: string | number | null
  createdAt: string
  updatedAt: string
  ingredients: RecipeIngredient[]
  photos: Photo[]
  steps: Step[]
}

export interface RecipeList {
  data: Recipe[]
  total: number
}

export interface RecipeDraft {
  title: string
  preparationTime: number | null
  cookingTime: number | null
  ingredients: { name: string; quantity: number | undefined; unit: string }[]
  steps: { position: number; text: string }[]
}

/** `url` est relative (« titre/fichier.jpg ») : adaptez /photos à votre backend */
export function photoUrl({ url }: Photo): string {
  const baseUrl = `${API_URL.replace(/\/api$/, '')}/photos`
  return `${baseUrl}/${url.split('/').map(encodeURIComponent).join('/')}`
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...init.headers },
  })

  if (!response.ok) {
    throw new ApiError(response.status, `Erreur API ${response.status} sur ${path}`)
  }
  return response.json() as Promise<T>
}

export const apiService = {
  /** GET /units -> string[] */
  getUnits(signal?: AbortSignal): Promise<string[]> {
    return request<string[]>('/units', { signal })
  },

  /** POST /recipes/:id/photo (multipart, champ "files") -> Recipe */
  addPhoto(id: number | string, photo: File): Promise<Recipe> {
    const body = new FormData()
    body.append('file', photo)
    return request<Recipe>(`/recipes/${encodeURIComponent(id)}/photo`, { method: 'POST', body })
  },
  
  /** POST /ocr (multipart, champ "image") -> recette créée */
  importFromImage(image: File, signal?: AbortSignal): Promise<Recipe> {
    const body = new FormData()
    body.append('image', image)
    return request<Recipe>(`/ocr?lang=${getLocale()}`, { method: 'POST', body, signal })
  },

   /** PATCH /recipes/:id -> Recipe (remplace ingrédients et étapes) */
  updateRecipe(id: number | string, draft: RecipeDraft): Promise<Recipe> {
    return request<Recipe>(`/recipes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    })
  },

  /** POST /recipes -> Recipe */
  createRecipe(draft: RecipeDraft): Promise<Recipe> {
    return request<Recipe>('/recipes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    })
  },

  /** GET /recipes -> { data, total } */
  getRecipes(signal?: AbortSignal): Promise<RecipeList> {
    return request<RecipeList>('/recipes', { signal })
  },

  /** GET /recipes/:id -> Recipe */
  getRecipe(id: number | string, signal?: AbortSignal): Promise<Recipe> {
    return request<Recipe>(`/recipes/${encodeURIComponent(id)}`, { signal })
  },

  /** GET /recipes?search=... -> { data, total } */
  async searchRecipes(query: string, signal?: AbortSignal): Promise<Recipe[]> {
    const params = new URLSearchParams({ search: query })
    const { data } = await request<RecipeList>(`/recipes?${params}`, { signal })
    return data
  },
}