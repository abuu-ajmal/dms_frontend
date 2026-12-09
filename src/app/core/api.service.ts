import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';

type Params = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

/** Thin wrapper: every call goes to the configured API base URL only. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  readonly base = environment.apiUrl;

  get<T>(path: string, params?: Params) {
    return this.http.get<T>(this.url(path), { params: this.params(params) });
  }

  post<T>(path: string, body: unknown = {}) {
    return this.http.post<T>(this.url(path), body);
  }

  put<T>(path: string, body: unknown) {
    return this.http.put<T>(this.url(path), body);
  }

  patch<T>(path: string, body: unknown) {
    return this.http.patch<T>(this.url(path), body);
  }

  delete<T>(path: string) {
    return this.http.delete<T>(this.url(path));
  }

  blob(path: string, params?: Params) {
    return this.http.get(this.url(path), { params: this.params(params), responseType: 'blob' });
  }

  private url(path: string): string {
    // Paths are app constants with numeric ids; refuse anything that could leave the API.
    if (!/^[a-z0-9\-/]+$/i.test(path)) {
      throw new Error('Invalid API path');
    }
    return `${this.base}/${path}`;
  }

  private params(p?: Params): HttpParams {
    let hp = new HttpParams();
    for (const [k, v] of Object.entries(p ?? {})) {
      if (Array.isArray(v)) v.forEach((x) => (hp = hp.append(`${k}[]`, String(x))));
      else if (v !== null && v !== undefined && v !== '') hp = hp.set(k, String(v));
    }
    return hp;
  }
}
