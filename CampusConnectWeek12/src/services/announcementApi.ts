import type { ApiPost } from '@/types/apiPost';

const API_URL = 'https://jsonplaceholder.typicode.com/posts';

function isApiPost(value: unknown): value is ApiPost {
  return (
    typeof value === 'object' &&
    value !== null &&
    'userId' in value &&
    typeof value.userId === 'number' &&
    'id' in value &&
    typeof value.id === 'number' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'body' in value &&
    typeof value.body === 'string'
  );
}

export async function getAnnouncements(): Promise<ApiPost[]> {
  const response = await fetch(API_URL);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new Error('Unexpected API response format.');
  }

  return data.map((item: unknown) => {
    if (!isApiPost(item)) {
      throw new Error('Unexpected API response format.');
    }

    return {
      userId: item.userId,
      id: item.id,
      title: item.title,
      body: item.body,
    };
  });
}
