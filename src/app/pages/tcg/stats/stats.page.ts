import { Component, DestroyRef, inject, Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import moment from 'moment';
import { PeriodEnum } from 'src/app/constants/PeriodEnum';
import { CardService } from 'src/app/services/card.service';
import { FileService } from 'src/app/services/capacitor.services.common/file.service';
import { StatistiqueService } from 'src/app/services/statistique.service';
import { CardPricingService } from 'src/app/services/card-pricing.service';
import { BreakdownChartResult } from 'src/app/models/Result/BreakdownChartResult';
import { AdvancementResult } from 'src/app/models/Result/AdvancementResult';
import { CollectionValueChartResult } from 'src/app/models/Result/CollectionValueChartResult';
import { ExpensiveCardResult } from 'src/app/models/Result/ExpensiveCardResult';

@Component({
    standalone: false,
    selector: 'app-stats',
    templateUrl: './stats.page.html',
    styleUrls: ['./stats.page.scss'],
})
export class StatsPage { 
    private destroyRef = inject(DestroyRef);
  
    protected activeCurrentPeriod = signal<PeriodEnum>(PeriodEnum.TWELVE_MONTH);
    protected disableUpdatePricings = signal<boolean>(false);

    protected daysPastUpdated: Signal<number>;
    protected expensiveCardResult: Signal<ExpensiveCardResult>;
    protected collectionValueChartResult: Signal<CollectionValueChartResult>;
    protected breakdownChartResult: Signal<BreakdownChartResult>;
    protected advancementResult: Signal<AdvancementResult>;

    protected periodEnum = PeriodEnum;
    
    constructor(
        private cardService: CardService, 
        private statistiqueService: StatistiqueService, 
        private cardPricingService: CardPricingService,
        private fileService: FileService)
    {
        moment.locale('fr');

        this.cardService.cardsChanged
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.onUpdatePricings();
            });


        this.cardPricingService.pricingChanged
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.ngOnInit();
            });

        this.daysPastUpdated = this.cardPricingService._daysPastUpdated;
        this.expensiveCardResult = this.statistiqueService.expensiveCardResult;
        this.collectionValueChartResult = this.statistiqueService.collectionValueChartResult;
        this.breakdownChartResult = this.statistiqueService.breakdownChartResult;
        this.advancementResult = this.statistiqueService.advancementResult;
    }

    async ngOnInit(){
        const periods = this.statistiqueService.getPeriods(this.activeCurrentPeriod());

        this.cardPricingService.setDaysPastUpdated(await this.cardPricingService.getDaysPastUpdated());

        this.statistiqueService.loadAdvancementResult();
        this.statistiqueService.loadBreakdownChartResult();
        this.statistiqueService.loadCollectionValueChartResult(periods);
        this.statistiqueService.loadExpensiveCardResult();
    }

    async onUpdatePricings(){
        this.setDisableUpdatePricings(true);

        await this.cardPricingService.updatePricings();

        this.cardPricingService.notifyPricingChanged();
        this.cardPricingService.setDaysPastUpdated(await this.cardPricingService.getDaysPastUpdated());

        this.setDisableUpdatePricings(false);  
        
        this.ngOnInit();
    }
    
    async onPeriodChanged(periodEnum: PeriodEnum){
        const periods = this.statistiqueService.getPeriods(periodEnum);

        this.updateActiveCurrentPeriod(periodEnum);

        // reconstruction du graphique
        this.statistiqueService.loadCollectionValueChartResult(periods);
    }

    getSrc(path: string){
        return this.fileService.getUrlWeb(this.fileService.getPathUri(this.fileService.documentsUri(), path));
    }

    setDisableUpdatePricings(value: boolean){
        this.disableUpdatePricings.set(value);
    } 
    
    updateActiveCurrentPeriod(value: PeriodEnum){
        this.activeCurrentPeriod.update((currentPeriod) => value);
    }
}
