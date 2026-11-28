import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  Renderer2,
} from '@angular/core';

@Directive({
  selector: '[appTooltip]',
  standalone: true,
})
export class TooltipDirective implements OnDestroy {
  @Input('appTooltip') tooltipText = '';

  private tooltipElement: HTMLElement | null = null;

  constructor(
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2
  ) {}

  @HostListener('mouseenter')
  onMouseEnter(): void {
    if (!this.tooltipText || this.tooltipElement) {
      return;
    }
    this.createTooltip();
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    this.removeTooltip();
  }

  ngOnDestroy(): void {
    this.removeTooltip();
  }

  private createTooltip(): void {
    this.renderer.setStyle(this.el.nativeElement, 'position', 'relative');
    this.renderer.setStyle(this.el.nativeElement, 'z-index', '100');

    this.tooltipElement = this.renderer.createElement('span');

    const textNode = this.renderer.createText(this.tooltipText);
    this.renderer.appendChild(this.tooltipElement, textNode);

    const classes = [
      'app-tooltip-bubble',
      'absolute',
      'z-50',
      'left-0',
      'top-full',
      'mt-1.5',
      'px-3',
      'py-2',
      'text-[11px]',
      'font-normal',
      'normal-case',
      'tracking-normal',
      'leading-relaxed',
      'text-zinc-100',
      'bg-zinc-900',
      'rounded-lg',
      'shadow-xl',
      'pointer-events-none',
      'whitespace-normal',
      'break-words',
      'w-64',
      'max-w-[260px]',
      'border',
      'border-zinc-700',
    ];
    for (const cls of classes) {
      this.renderer.addClass(this.tooltipElement, cls);
    }

    this.renderer.appendChild(this.el.nativeElement, this.tooltipElement);
  }

  private removeTooltip(): void {
    if (this.tooltipElement) {
      this.renderer.removeChild(this.el.nativeElement, this.tooltipElement);
      this.tooltipElement = null;
    }
    this.renderer.removeStyle(this.el.nativeElement, 'z-index');
  }
}
