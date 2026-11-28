import { DOCUMENT } from '@angular/common';
import {
  Directive,
  ElementRef,
  HostListener,
  inject,
  Input,
  OnInit,
  Renderer2,
} from '@angular/core';

@Directive({
  selector: '[appHighlight]',
  standalone: true,
})
export class HighlightDirective implements OnInit {
  private readonly document = inject(DOCUMENT, { optional: true });

  /**
   * Couleur de survol personnalisée (par exemple '#f1f5f9' par défaut).
   */
  @Input('appHighlight') highlightColor: string = '#f1f5f9';

  private originalColor: string = '';

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.originalColor = this.el.nativeElement.style.backgroundColor || '';
  }

  @HostListener('mouseenter')
  onMouseEnter(): void {
    const isDark =
      this.document?.documentElement?.classList?.contains('dark') ?? false;
    const defaultHover = isDark ? '#222228' : '#f1f5f9';

    const targetColor =
      this.highlightColor && this.highlightColor !== '#f1f5f9'
        ? this.highlightColor
        : defaultHover;

    this.renderer.setStyle(
      this.el.nativeElement,
      'backgroundColor',
      targetColor
    );
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.renderer.setStyle(
      this.el.nativeElement,
      'backgroundColor',
      this.originalColor
    );
  }
}
