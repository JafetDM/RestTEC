import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Componente raíz de RestTEC Web: solo aloja el enrutador. */
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
