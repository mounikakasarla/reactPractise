// Q88. Reusable API client with interceptors
//
// Input:  const api = createApiClient({ baseURL: 'https://api.site.com' });
//         api.use('request', (config) => ({ ...config, headers: { ...config.headers, Authorization } }));
//         await api.get('/users', { params: { _limit: 2 } });
// Output: GET https://api.site.com/users?_limit=2 with the header -> the parsed data
//         404 -> throws ApiError with status 404
//         no answer in 10s -> throws a TimeoutError
//
// Key points:
// - Interceptors are lists of functions. Each gets the result of the one before.
//   Use them for auth headers, logging and error reporting.
// - fetch doesn't throw on 4xx/5xx, so do it once here for the whole app
// - Create it with a function, so each API and each test can have its own client
import { useState } from 'react';

class ApiError extends Error {
  constructor(status, data) {
    super(`Request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function createApiClient({ baseURL = '', timeout = 10_000 } = {}) {
  const interceptors = { request: [], response: [], error: [] };

  async function runAll(type, value) {
    for (const interceptor of interceptors[type]) value = await interceptor(value);
    return value;
  }

  async function request(method, path, { params, body, headers, signal } = {}) {
    try {
      const query = params ? `?${new URLSearchParams(params)}` : '';
      const config = await runAll('request', {
        url: baseURL + path + query,
        method,
        headers: { ...(body && { 'Content-Type': 'application/json' }), ...headers },
        body,
      });

      // Stop on timeout OR when the caller cancels
      const signals = [AbortSignal.timeout(timeout), signal].filter(Boolean);
      const res = await fetch(config.url, {
        method: config.method,
        headers: config.headers,
        body: config.body && JSON.stringify(config.body),
        signal: AbortSignal.any(signals),
      });

      const isJson = res.headers.get('content-type')?.includes('json');
      const data = isJson ? await res.json() : await res.text(); // 204 gives ''
      if (!res.ok) throw new ApiError(res.status, data);

      const response = await runAll('response', { data, status: res.status, config });
      return response.data;
    } catch (error) {
      throw await runAll('error', error); // an error interceptor must return an error
    }
  }

  return {
    get: (path, options) => request('GET', path, options),
    post: (path, body, options) => request('POST', path, { ...options, body }),
    put: (path, body, options) => request('PUT', path, { ...options, body }),
    delete: (path, options) => request('DELETE', path, options),
    // Returns a function that removes the interceptor
    use(type, interceptor) {
      interceptors[type].push(interceptor);
      return () => {
        interceptors[type] = interceptors[type].filter((i) => i !== interceptor);
      };
    },
  };
}

// --- Demo --------------------------------------------------------------------
const api = createApiClient({ baseURL: 'https://jsonplaceholder.typicode.com' });

api.use('request', (config) => ({
  ...config,
  headers: { ...config.headers, Authorization: 'Bearer demo-token' },
}));
api.use('response', (response) => {
  console.log(response.config.method, response.config.url, response.status);
  return response;
});
api.use('error', (error) => {
  console.log('Report to monitoring:', error.message);
  return error;
});

export default function Q88ApiClient() {
  const [result, setResult] = useState('');

  const run = async (call) => {
    setResult('Loading...');
    try {
      setResult(JSON.stringify(await call(), null, 2));
    } catch (error) {
      setResult(`${error.name}: ${error.message}`);
    }
  };

  return (
    <main className="app mc">
      <h1>API client</h1>
      <div className="mc-row">
        <button onClick={() => run(() => api.get('/todos', { params: { _limit: 2 } }))}>GET</button>
        <button onClick={() => run(() => api.post('/posts', { title: 'Hello' }))}>POST</button>
        <button onClick={() => run(() => api.get('/not-found'))}>404</button>
      </div>
      <pre style={{ overflowX: 'auto' }}>{result}</pre>
      <p className="mc-muted">Open the console to see the interceptors.</p>
    </main>
  );
}
