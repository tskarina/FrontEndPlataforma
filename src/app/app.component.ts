import { Component, OnInit } from '@angular/core';
import { aplicarPaleta, paletaSalva } from './shared/utils/paletas';

@Component({
  selector: 'app-root',
  standalone: false,
  template: '<router-outlet></router-outlet>'
})
export class AppComponent implements OnInit {
  ngOnInit(): void {
    aplicarPaleta(paletaSalva());
    const saved = localStorage.getItem('theme');
    const prefereDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefereDark)) {
      document.documentElement.classList.add('dark');
    }
  }
}
