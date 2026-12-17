import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { GalaxyComponent } from './galaxy/galaxy.component';
import { PrettierDemoComponent } from './prettier-demo/prettier-demo.component';

const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./ai/pages/overview/ai-overview.component').then((m) => m.AiOverviewComponent),
  },
  {
    path: 'gemini',
    loadComponent: () =>
      import('./ai/pages/gemini-demo/gemini-demo.component').then((m) => m.GeminiDemoComponent),
  },
  {
    path: 'firebase-ai',
    loadComponent: () =>
      import('./ai/pages/firebase-ai-demo/firebase-ai-demo.component').then(
        (m) => m.FirebaseAiDemoComponent
      ),
  },
  {
    path: 'webllm',
    loadComponent: () =>
      import('./ai/pages/webllm-demo/webllm-demo.component').then((m) => m.WebLlmDemoComponent),
  },
  {
    path: 'webnn',
    loadComponent: () =>
      import('./ai/pages/webnn-demo/webnn-demo.component').then((m) => m.WebNnDemoComponent),
  },
  {
    path: 'legacy/galaxy',
    component: GalaxyComponent,
  },
  {
    path: 'legacy/prettier',
    component: PrettierDemoComponent,
  },
  {
    path: '**',
    redirectTo: '',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
