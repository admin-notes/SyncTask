import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Note } from '../models/note.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class NotesService {
  private apiUrl = 'http://localhost:8080/api/notes';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();

    console.log('Preparando headers...');
    console.log('Token:', token ? 'Presente' : 'AUSENTE');

    if (!token) {
      console.error('ERROR: No hay token disponible');
    }

    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    });

    console.log('📋 Headers creados:', headers.keys());

    return headers;
  }

  getAllNotes(): Observable<Note[]> {
    console.log('📝 Obteniendo todas las notas...');
    console.log('🌐 URL:', this.apiUrl);

    const headers = this.getHeaders();

    return this.http.get<Note[]>(this.apiUrl, { headers });
  }

  getNoteById(id: number): Observable<Note> {
    console.log('Obteniendo nota ID:', id);
    return this.http.get<Note>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }

  createNote(note: Note): Observable<Note> {
    console.log('Creando nota:', note.title);
    return this.http.post<Note>(this.apiUrl, note, { headers: this.getHeaders() });
  }

  updateNote(id: number, note: Note): Observable<Note> {
    console.log('✏Actualizando nota ID:', id);
    return this.http.put<Note>(`${this.apiUrl}/${id}`, note, { headers: this.getHeaders() });
  }

  deleteNote(id: number): Observable<void> {
    console.log('🗑Eliminando nota ID:', id);
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}
