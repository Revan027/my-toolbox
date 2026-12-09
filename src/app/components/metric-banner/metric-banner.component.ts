import { Component, DestroyRef, inject, OnInit, Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MetricBannerResult } from 'src/app/models/MetricBannerResult';
import { CardPricingService } from 'src/app/services/card-pricing.service';
import { CardService } from 'src/app/services/card.service';
import { StatistiqueService } from 'src/app/services/statistique.service';

@Component({
  standalone: false,
  selector: 'app-metric-banner',
  templateUrl: './metric-banner.component.html',
  styleUrls: ['./metric-banner.component.scss'],
})
export class MetricBannerComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  protected metricBannerResult: Signal<MetricBannerResult>;

  constructor(
    private statistiqueService: StatistiqueService, 
    private cardService: CardService,
    private cardPricingService: CardPricingService
  ) 
  {
    this.metricBannerResult = this.statistiqueService.metricBannerResult;

    this.cardService.cardsChanged
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.statistiqueService.resfreshMetricBanner();
      }); 

    this.cardPricingService.pricingChanged
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
          this.statistiqueService.resfreshMetricBanner();
      });
  }

  ngOnInit() {
    this.statistiqueService.resfreshMetricBanner();
  }
}
