import {Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute,Router } from '@angular/router';
import { Note } from '../../models/note.model';
import { NotesService } from '../../services/notes.service';
import { marked } from 'marked';
import {FormsModule} from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-note-editor',
  imports: [
    FormsModule
  ],
  templateUrl: './note-editor.html',
  styleUrl: './note-editor.css',
})
export class NoteEditorComponent implements OnInit {
  note: Note = { title: '', content: '' };
  isEditMode = false;
  noteId?: number;
  showPreview = signal(false);
  isSaving = false;
  lastSaved?: Date;
  autoSaveTimer: any;

  // Estadísticas
  wordCount = 0;
  charCount = 0;
  lineCount = 0;

  constructor(
    private notesService: NotesService,
    private route: ActivatedRoute,
    private router: Router,
    private sanitizer: DomSanitizer
  ) {
    // Configurar marked para mejor renderizado
    marked.setOptions({
      breaks: true,
      gfm: true,
    });
  }

  ngOnInit(): void {
    console.log('📝 NoteEditorComponent iniciado');

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.noteId = +id;
      this.loadNote(this.noteId);
    } else {
      console.log('➕ Modo creación de nota');
      this.updateStats();
    }
  }

  ngOnDestroy(): void {
    // Limpiar timer de auto-guardado
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
    }
  }

  /**
   * Carga una nota existente
   */
  loadNote(id: number): void {
    console.log('📥 Cargando nota ID:', id);

    this.notesService.getNoteById(id).subscribe({
      next: (note) => {
        console.log('✅ Nota cargada:', note);
        this.note = note;
        this.updateStats();
      },
      error: (error) => {
        console.error('❌ Error al cargar nota:', error);
        alert('No se pudo cargar la nota');
        this.router.navigate(['/notes']);
      }
    });
  }

  /**
   * Guarda la nota (crear o actualizar)
   */
  onSubmit(): void {
    if (!this.note.title.trim()) {
      alert('Por favor, ingresa un título para la nota');
      return;
    }

    if (!this.note.content.trim()) {
      alert('Por favor, agrega contenido a la nota');
      return;
    }

    console.log('💾 Guardando nota...');
    this.isSaving = true;

    const operation = this.isEditMode && this.noteId
      ? this.notesService.updateNote(this.noteId, this.note)
      : this.notesService.createNote(this.note);

    operation.subscribe({
      next: (savedNote) => {
        console.log('✅ Nota guardada exitosamente:', savedNote);
        this.isSaving = false;
        this.lastSaved = new Date();

        // Redirigir después de un breve delay
        setTimeout(() => {
          this.router.navigate(['/notes']);
        }, 500);
      },
      error: (error) => {
        console.error('❌ Error al guardar nota:', error);
        this.isSaving = false;
        alert('No se pudo guardar la nota. Por favor, intenta de nuevo.');
      }
    });
  }

  /**
   * Cancela la edición y regresa al listado
   */
  cancel(): void {
    if (this.hasUnsavedChanges()) {
      if (confirm('Tienes cambios sin guardar. ¿Estás seguro de que deseas salir?')) {
        this.router.navigate(['/notes']);
      }
    } else {
      this.router.navigate(['/notes']);
    }
  }

  /**
   * Alterna entre modo edición y preview
   */
  togglePreview(): void {
    this.showPreview.update(value => !value);
    console.log('👁️ Preview:', this.showPreview());
  }

  /**
   * Obtiene el HTML renderizado del markdown
   */
  getMarkdownPreview(): SafeHtml {
    if (!this.note.content) {
      return this.sanitizer.sanitize(1, '<p class="empty-preview">Comienza a escribir para ver el preview...</p>') || '';
    }

    try {
      const html = marked(this.note.content) as string;
      return this.sanitizer.bypassSecurityTrustHtml(html);
    } catch (error) {
      console.error('Error rendering markdown:', error);
      return this.sanitizer.sanitize(1, '<p class="error-preview">Error al renderizar el markdown</p>') || '';
    }
  }

  /**
   * Inserta sintaxis markdown en la posición del cursor
   */
  insertMarkdown(syntax: string, type: 'wrap' | 'insert' = 'insert'): void {
    const textarea = document.getElementById('content-textarea') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = this.note.content.substring(start, end);
    const beforeText = this.note.content.substring(0, start);
    const afterText = this.note.content.substring(end);

    let newText = '';
    let cursorPos = start;

    if (type === 'wrap' && selectedText) {
      // Envolver texto seleccionado
      if (syntax.includes('||')) {
        const parts = syntax.split('||');
        newText = beforeText + parts[0] + selectedText + parts[1] + afterText;
        cursorPos = start + parts[0].length + selectedText.length + parts[1].length;
      } else {
        newText = beforeText + syntax + selectedText + syntax + afterText;
        cursorPos = start + syntax.length + selectedText.length + syntax.length;
      }
    } else {
      // Insertar sintaxis
      if (syntax.includes('||')) {
        const parts = syntax.split('||');
        newText = beforeText + parts[0] + parts[1] + afterText;
        cursorPos = start + parts[0].length;
      } else {
        newText = beforeText + syntax + afterText;
        cursorPos = start + syntax.length;
      }
    }

    this.note.content = newText;
    this.updateStats();

    // Restaurar posición del cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(cursorPos, cursorPos);
    }, 0);
  }

  /**
   * Atajos de teclado del toolbar
   */
  onKeyPress(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey) {
      switch (event.key) {
        case 'b':
          event.preventDefault();
          this.insertMarkdown('**||**', 'wrap');
          break;
        case 'i':
          event.preventDefault();
          this.insertMarkdown('*||*', 'wrap');
          break;
        case 's':
          event.preventDefault();
          this.onSubmit();
          break;
        case 'p':
          event.preventDefault();
          this.togglePreview();
          break;
      }
    }
  }

  /**
   * Actualiza estadísticas del contenido
   */
  onContentChange(): void {
    this.updateStats();

    // Auto-guardado cada 30 segundos
    if (this.autoSaveTimer) {
      clearTimeout(this.autoSaveTimer);
    }

    this.autoSaveTimer = setTimeout(() => {
      if (this.isEditMode && this.noteId && this.note.title && this.note.content) {
        console.log('💾 Auto-guardando...');
        this.autoSave();
      }
    }, 30000);
  }

  /**
   * Auto-guardado silencioso
   */
  autoSave(): void {
    if (!this.noteId) return;

    this.notesService.updateNote(this.noteId, this.note).subscribe({
      next: () => {
        this.lastSaved = new Date();
        console.log('✅ Auto-guardado exitoso');
      },
      error: (error) => {
        console.error('❌ Error en auto-guardado:', error);
      }
    });
  }

  /**
   * Actualiza las estadísticas del contenido
   */
  updateStats(): void {
    const content = this.note.content || '';

    // Palabras
    this.wordCount = content.trim()
      ? content.trim().split(/\s+/).length
      : 0;

    // Caracteres (sin espacios)
    this.charCount = content.replace(/\s/g, '').length;

    // Líneas
    this.lineCount = content.split('\n').length;
  }

  /**
   * Verifica si hay cambios sin guardar
   */
  hasUnsavedChanges(): boolean {
    return this.note.title.trim() !== '' || this.note.content.trim() !== '';
  }

  /**
   * Formatea el tiempo desde el último guardado
   */
  getLastSavedText(): string {
    if (!this.lastSaved) return '';

    const now = new Date();
    const diffMs = now.getTime() - this.lastSaved.getTime();
    const diffSecs = Math.floor(diffMs / 1000);

    if (diffSecs < 60) return 'hace unos segundos';
    if (diffSecs < 3600) return `hace ${Math.floor(diffSecs / 60)} min`;
    return `hace ${Math.floor(diffSecs / 3600)} h`;
  }

  /**
   * Inserta una tabla markdown
   */
  insertTable(): void {
    const table = '\n| Columna 1 | Columna 2 | Columna 3 |\n|-----------|-----------|-----------|  \n| Dato 1    | Dato 2    | Dato 3    |\n| Dato 4    | Dato 5    | Dato 6    |\n';
    this.insertMarkdown(table);
  }

  /**
   * Inserta un bloque de código
   */
  insertCodeBlock(): void {
    this.insertMarkdown('\n```javascript\n||\n```\n', 'insert');
  }

  /**
   * Inserta una lista de tareas
   */
  insertTaskList(): void {
    this.insertMarkdown('\n- [ ] Tarea 1\n- [ ] Tarea 2\n- [x] Tarea completada\n');
  }
}
