import { Routes } from '@angular/router';

import { ToolsComponent } from './tools.component';

export const routes: Routes = [
  { path: '', component: ToolsComponent, pathMatch: 'full' },
  { path: 'bpm', loadComponent: () => import('./bpm/bpm.component') },
  { path: 'dj-name', loadComponent: () => import('./dj-name/dj-name.component') },
  { path: 'technics-1200-lookup', loadComponent: () => import('./technics-lookup/technics-lookup.component') },
  { path: 'roster', loadComponent: () => import('./roster/roster.component') },
  { path: 'soundboard', loadChildren: () => import('./soundboard/soundboard.routes').then(m => m.routes) },
  { path: '808', loadComponent: () => import('./808/808.component') },
  { path: 'mpc', loadComponent: () => import('./mpc/mpc.component') },
  { path: 'synth', loadComponent: () => import('./synth/synth.component') },
  { path: 'word-search', loadComponent: () => import('./word-search/word-search.component') },
];
