import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { NotesService } from '../../services/notes.service';
import { AuthService } from '../../services/auth.service';
import { Note } from '../../models/note.model';

@Component({
  selector: 'app-notes-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notes-list.html',
  styleUrls: ['./notes-list.css']
})
export class NotesListComponent implements OnInit {

  notes = signal<Note[]>([]);
  errorMessage = signal<string | null>(null);

  constructor(
    private notesService: NotesService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('🚀 NotesListComponent iniciado');

    if (!this.authService.isAuthenticated()) {
      console.warn('❌ Sesión no válida. Redirigiendo...');
      this.router.navigate(['/login']);
      return;
    }

    this.loadNotes();
  }

  /**
   * Carga todas las notas del usuario actual
   */
  loadNotes(): void {
    this.errorMessage.set('');

    this.notesService.getAllNotes().subscribe({
      next: (notes) => {
        console.log('📥 Notas recibidas:', notes.length);

        this.notes.set(notes);  // ✔️ actualizar signal

        if (notes.length === 0) {
          console.log('ℹ️ No hay notas');
        }
      },
      error: (error) => {
        console.error('❌ Error al cargar notas:', error);

        if (error.status === 401 || error.status === 403) {
          this.errorMessage.set('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');

          setTimeout(() => {
            this.authService.logout();
            this.router.navigate(['/login']);
          }, 2000);

        } else if (error.status === 0) {
          this.errorMessage.set('No se puede conectar con el servidor.');
        } else if (error.status === 500) {
          this.errorMessage.set('Error interno en el servidor.');
        } else {
          this.errorMessage.set('No se pudieron cargar las notas.');
        }
      }
    });
  }

  /**
   * Navega a creación de nota
   */
  createNote(): void {
    this.router.navigate(['/notes/new']);
  }

  /**
   * Navega a edición
   */
  editNote(id: number): void {
    this.router.navigate(['/notes/edit', id]);
  }

  /**
   * Elimina una nota con signals correctamente
   */
  deleteNote(id: number): void {
    const note = this.notes().find(n => n.id === id);
    const title = note?.title ?? 'esta nota';

    if (!confirm(`¿Deseas eliminar "${title}"?`)) return;

    this.notesService.deleteNote(id).subscribe({
      next: () => {
        console.log('🗑️ Nota eliminada');

        // ✔️ Actualización optimista del signal
        this.notes.update(list => list.filter(n => n.id !== id));
      },
      error: (error) => {
        console.error('❌ Error al eliminar nota:', error);
        alert('Error al eliminar la nota');
      }
    });
  }

  logout(): void {
    if (confirm('¿Cerrar sesión?')) {
      this.authService.logout();
      this.router.navigate(['/login']);
    }
  }

  /**
   * Preview básico sin markdown
   */
  getPreviewText(content: string): string {
    if (!content) return 'Sin contenido...';

    const clean = content
      .replace(/#{1,6}\s+/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/_(.*?)_/g, '$1')
      .replace(/~~(.*?)~~/g, '$1')
      .replace(/\[(.*?)\]\(.+?\)/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/>\s+/g, '')
      .replace(/[-*+]\s+/g, '• ')
      .replace(/\d+\.\s+/g, '• ')
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return clean.length > 150 ? clean.slice(0, 150) + '...' : clean;
  }

  getWordCount(content: string): number {
    if (!content) return 0;
    return this.getPreviewText(content).split(/\s+/).filter(x => x).length;
  }

  getRelativeTime(date: Date | string): string {
    const d = new Date(date);
    const now = new Date();

    const diff = now.getTime() - d.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Hoy';
    if (days === 1) return 'Ayer';
    if (days < 7) return `Hace ${days} días`;
    if (days < 30) return `Hace ${Math.floor(days / 7)} semanas`;
    if (days < 365) return `Hace ${Math.floor(days / 30)} meses`;

    return `Hace ${Math.floor(days / 365)} años`;
  }
}
