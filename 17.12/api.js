const BASE_URL = "https://rickandmortyapi.com";
const cache = new Map();

export async function fetchEpisodesPage({
  query = "",
  page = 1,
  signal,
} = {}) {
  const cacheKey = `${query}|${page}`;

  // Если страница уже есть в кэше, возвращаем её без сетевого запроса
  if (cache.has(cacheKey)) {
    return { ...cache.get(cacheKey), fromCache: true };
  }

  const params = new URLSearchParams({ page: String(page) });
  if (query) {
    params.set("name", query);
  }

  const response = await fetch(`${BASE_URL}?${params.toString()}`, { signal });

  // Rick & Morty API возвращает 404, если по поисковому запросу ничего не найдено
  if (response.status === 404) {
    const emptyResult = { items: [], total: 0, totalPages: 1 };
    cache.set(cacheKey, emptyResult);
    return { ...emptyResult, fromCache: false };
  }

  if (!response.ok) {
    throw new Error(`Ошибка сервера: HTTP ${response.status}`);
  }

  const data = await response.json();
  const result = {
    items: data.results || [],
    total: data.info?.count || 0,
    totalPages: data.info?.pages || 1,
  };

  cache.set(cacheKey, result);
  return { ...result, fromCache: false };
}