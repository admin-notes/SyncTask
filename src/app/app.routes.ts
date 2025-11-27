import {RouterModule, Routes} from '@angular/router';
import { Login} from './components/login/login';
import {Register} from './components/register/register';
import {NotesListComponent} from './components/notes-list/notes-list';
import { NoteEditorComponent } from './components/note-editor/note-editor';
import {AuthGuard} from './guards/auth.guard';
import {NgModule} from '@angular/core';

export const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'register', component: Register},
  { path: 'notes', component: NotesListComponent, canActivate: [AuthGuard] },
  { path: 'notes/new', component: NoteEditorComponent, canActivate: [AuthGuard] },
  { path: 'notes/edit/:id', component: NoteEditorComponent, canActivate: [AuthGuard] }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})

export class AppRoutingModule { }
