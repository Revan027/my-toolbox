import { Injectable, signal } from '@angular/core';
import { tableName } from 'src/app/constants/table-names';
import { StorageService } from './capacitor.services.common/storage-service';
import { Card } from '../models/Card';
import { DataLineChart } from '../models/DataLineChart';
import moment from 'moment';
import { PeriodEnum } from '../constants/PeriodEnum';
import { MetricBannerResult } from '../models/Result/MetricBannerResult';
import { DashboardResult } from '../models/Result/DashboardResult';
import { ExpensiveCardResult } from '../models/Result/ExpensiveCardResult';
import { CollectionValueChartResult } from '../models/Result/CollectionValueChartResult';
import { BreakdownChartResult } from '../models/Result/BreakdownChartResult';
import { AdvancementResult } from '../models/Result/AdvancementResult';
import { ChartService } from './chart.service';


@Injectable({
    providedIn: 'root',
})
export class StatistiqueService {  
    private _metricBannerResult = signal<MetricBannerResult>(new MetricBannerResult());
    private _dashboardResult = signal<DashboardResult>(new DashboardResult());
    private _expensiveCardResult = signal<ExpensiveCardResult>(new ExpensiveCardResult());
    private _collectionValueChartResult = signal<CollectionValueChartResult>(new CollectionValueChartResult());
    private _breakdownChartResult = signal<BreakdownChartResult>(new BreakdownChartResult());
    private _advancementResult = signal<AdvancementResult>(new AdvancementResult());

    metricBannerResult = this._metricBannerResult.asReadonly();
    dashboardResult = this._dashboardResult.asReadonly();
    expensiveCardResult = this._expensiveCardResult.asReadonly();
    collectionValueChartResult = this._collectionValueChartResult.asReadonly();
    breakdownChartResult = this._breakdownChartResult.asReadonly();
    advancementResult = this._advancementResult.asReadonly();

    constructor(private storageService: StorageService, private chartService: ChartService) {
        moment.locale('fr');
    }

    private async countCardsByGeneration(generationID: number, isAcquired: boolean | undefined = undefined): Promise<number>{
        let result = await this.storageService.getDb().query(`
            SELECT COUNT(*) as totalCount
            FROM ${tableName.card} as card
            WHERE ${isAcquired != undefined ? "isAcquired IS ?" : "TRUE"} AND generationID = ?`, isAcquired != undefined ? [isAcquired, generationID] : [generationID]);
        
        return result.values != undefined ? result.values[0].totalCount : 0
    }  
    
    private async countLegendaryCards(isAcquired: boolean | undefined = undefined): Promise<number>{
        let result = await this.storageService.getDb().query(`
            SELECT COUNT(*) as totalCount
            FROM ${tableName.card} as card
            WHERE ${isAcquired != undefined ? "isAcquired IS ?" : "TRUE"} AND isLegendary = 1`, isAcquired != undefined ? [isAcquired] : []);
        
        return result.values != undefined ? result.values[0].totalCount : 0
    }
    
    async countPurchaseValueCards(): Promise<number>{
        let result = await this.storageService.getDb().query(`
            SELECT SUM(averagePrice) as totalCount FROM ${tableName.card}`);
        
        return result.values != undefined && result.values[0].totalCount != null ? result.values[0].totalCount : 0
    }

    async countMarketValueCards(): Promise<number>{
        let result = await this.storageService.getDb().query(`
            SELECT AVG(total_par_periode) AS totalCount
            FROM (
                SELECT SUM(amount) AS total_par_periode
                FROM ${tableName.cardHistoryPricing}
                GROUP BY cardHistoryPeriodID
            )`);

        return result.values != undefined && result.values[0].totalCount != null ? result.values[0].totalCount : 0
    }

    async countCards(): Promise<number>{
        let result = await this.storageService.getDb().query(`
            SELECT COUNT(*) as totalCount FROM ${tableName.card}`);
        
        return result.values != undefined ? result.values[0].totalCount : 0
    }

    async countMissingCards(): Promise<number>{
        let result = await this.storageService.getDb().query(`
            SELECT COUNT(*) as totalCount FROM ${tableName.card} 
            WHERE isAcquired IS FALSE`);
        
        return result.values != undefined ? result.values[0].totalCount : 0
    }

    async countAcquiredCards(): Promise<number>{
        let result = await this.storageService.getDb().query(`
            SELECT COUNT(*) as totalCount FROM ${tableName.card} 
            WHERE isAcquired IS TRUE`);
        
        return result.values != undefined ? result.values[0].totalCount : 0
    }

    getAveragePrice(totalValue: number, totalCard: number): number{
        return totalValue / totalCard;
    }

    getPercentage(currentValue: number, total: number): number{
        return (100 * currentValue) / total;
    }

    private getProgressionPercentage(initValue: number, finalValue: number): number{
        return ((finalValue - initValue) / initValue) * 100;
    }

    async getMonthlyPurchaseProgressPercentage(currentValue: number): Promise<number>{
        const periods = this.getPeriods(PeriodEnum.PREVIOUS_MONTH);
        
        // récupération de la valeur du mois dernier
        let result = await this.storageService.getDb().query(`
            SELECT SUM(averagePrice) as totalCount FROM ${tableName.card}
            WHERE DATE(dateAcquired || '-01') <= ?
            AND isAcquired = 1`, [periods[0]]);
           
        const initValue = result.values != undefined && result.values[0].totalCount  != null ? result.values[0].totalCount : 0;    
 
        return this.getProgressionPercentage(initValue, currentValue);
    }

    async getMonthlyMarketProgressPercentage(currentValue: number): Promise<number>{
        const periods = this.getPeriods(PeriodEnum.PREVIOUS_MONTH);
        
        // récupération de la valeur du mois dernier
        let result = await this.storageService.getDb().query(`
            SELECT SUM(price.amount) as totalCount 
            FROM ${tableName.cardHistoryPeriod} as period
            INNER JOIN ${tableName.cardHistoryPricing} AS price ON price.cardHistoryPeriodID = period.id 
            WHERE DATE(period.period || '-01') = ?`,
            [periods[0]]);
           
        const initValue = result.values != undefined && result.values[0].totalCount != null ? result.values[0].totalCount : 0;    

        return this.getProgressionPercentage(initValue, currentValue);
    }

    getPeriods(periodEnum: PeriodEnum): string[]{
        let startDate = undefined;
        let endDate = undefined;

        switch(periodEnum) {
            case PeriodEnum.SIX_MONTH:
                startDate = moment().add("-6", "months").format('YYYY-MM-01'); // commencement au 01 du mois
                endDate = moment().format('YYYY-MM-DD'); // fin à la date en cours
                break;
            case PeriodEnum.TWELVE_MONTH:
                startDate = moment().add("-12", "months").format('YYYY-MM-01'); // commencement au 01 du mois
                endDate = moment().format('YYYY-MM-DD'); // fin à la date en cours
                break;
            case PeriodEnum.PREVIOUS_MONTH:
                startDate = moment().add("-1", "months").format('YYYY-MM-01'); // commencement au 01 du mois
                endDate = moment().format('YYYY-MM-DD'); // fin à la date en cours
                break;
            case PeriodEnum.ALL:
                startDate = moment().format('2024-01-01'); // commencement au 01 du mois
                endDate = moment().format('YYYY-MM-DD'); // fin à la date en cours
                break;
        }

        return [startDate, endDate];
    }

    async getMostExpensiveCard(): Promise<Card[]>{
        let result = await this.storageService.getDb().query(`
            SELECT card.name, card.srcPicture, card.averagePrice, serie.name as serie_name FROM ${tableName.card} as card
            INNER JOIN ${tableName.generation} AS generation ON ${tableName.generation}.id = generationID
            INNER JOIN ${tableName.serie} AS serie ON ${tableName.serie}.id = card.serieId
            ORDER BY averagePrice DESC LIMIT 6`);
        
        const cards: Card[] = result.values?.map((data: any)=>{
            return Card.fromSQL(data);
        })|| [];   

        return cards;
    }

    async getPercentageLegendaryCompletion(): Promise<number>{
        const total = await this.countLegendaryCards();
        const currentValue = await this.countLegendaryCards(true);

        return this.getPercentage(currentValue, total);
    }

    async getPercentageGenerationCompletion(generationID: number): Promise<number>{
        const total = await this.countCardsByGeneration(generationID);
        const currentValue = await this.countCardsByGeneration(generationID, true);

        return this.getPercentage(currentValue, total);
    }

    async getPercentageGlobalCompletion(): Promise<number>{
        const total = await this.countCards();
        const currentValue = await this.countAcquiredCards();

        return this.getPercentage(currentValue, total);
    }
    
    async getTotalPurchaseChart(startBegin: string, endBegin: string): Promise<DataLineChart[]>{   
        let dataLinesChart: DataLineChart[] = [];
        let currentPeriod = moment(startBegin);
        let endPeriod = moment(endBegin);
        let startValue = 0;

        // recherche de la valeur de la collection avant la date de début
       let result = await this.storageService.getDb().query(`
            SELECT SUM(averagePrice) as totalCount 
            FROM ${tableName.card}
            WHERE DATE(dateAcquired || '-01') < ?
            AND isAcquired = 1`, [startBegin]);

        startValue = result.values != undefined && result.values[0].totalCount != undefined ? result.values[0].totalCount : 0;
        
        let previousValue = startValue;

         // on parcours sur chaque mois et on calcul le total
        while(currentPeriod < endPeriod){

            result = await this.storageService.getDb().query(`
                SELECT SUM(averagePrice) as totalCount, dateAcquired as libelle  
                FROM ${tableName.card}
                WHERE DATE(dateAcquired || '-01') = ?
                AND isAcquired = 1`,
                [currentPeriod.format('YYYY-MM-01')]);
            
            const values: any[] = result.values ?? []; 

            dataLinesChart.push( 
            {
                libelle: currentPeriod.format('MM/YY'), 
                value: (Math.round((values[0].totalCount + previousValue) * 100) / 100) // on arrondie pour éviter des chiffres infinie du a sql lite
            });
           
            previousValue += values[0].totalCount;
            currentPeriod = currentPeriod.add('1', "months");
        } 

        return dataLinesChart;       
    }

     async getTotalMarketValueChart(startBegin: string, endBegin: string): Promise<DataLineChart[]>{  
        let dataLinesChart: DataLineChart[] = [];
        let currentPeriod = moment(startBegin);
        let endPeriod = moment(endBegin);
        let result;
       
        // ce graphique sui l'évolution dans le temps des cotes mensuel des cartes acquises
        while(currentPeriod < endPeriod){
            result = await this.storageService.getDb().query(`
                SELECT SUM(price.amount) as totalCount, period.period as libelle  
                FROM ${tableName.cardHistoryPeriod} as period
                INNER JOIN ${tableName.cardHistoryPricing} AS price ON price.cardHistoryPeriodID = period.id 
                WHERE DATE(period.period || '-01') = ?`,
                [currentPeriod.format('YYYY-MM-01')]);
            
            const values: any[] = result.values ?? []; 

            dataLinesChart.push( 
            {
                libelle: currentPeriod.format('MM/YY'), 
                value: (Math.round((values[0].totalCount) * 100) / 100) // on arrondie pour éviter des chiffres infinie du a sql lite
            });

            currentPeriod = currentPeriod.add('1', "months");
        } 
        return dataLinesChart;
    }

    async getBreakdownCategoryChart(): Promise<DataLineChart[]>{
        let result = await this.storageService.getDb().query(`
            SELECT COUNT(*) as totalCount, 
            CASE 
                WHEN card.isLegendary == 1 THEN 'Pokémon légendaire' 
                ELSE 'Pokémon non légendaire' 
            END AS libelle      
            FROM ${tableName.card} as card 
            WHERE isAcquired = 1
            GROUP BY isLegendary`);
        
        const lines: DataLineChart[] = result.values?.map((data: any)=>{
            return DataLineChart.fromSQL(data);
        })|| [];   

        return lines;
    } 

    async getBreakdownAcquisitionChart(): Promise<DataLineChart[]>{
        let result = await this.storageService.getDb().query(`
            SELECT COUNT(*) as totalCount, 
            CASE 
                WHEN card.isAcquired == 1 THEN 'Acquise' 
                ELSE 'Non acquise' 
            END AS libelle 
            FROM ${tableName.card} as card
            GROUP BY isAcquired`);
        
        const lines: DataLineChart[] = result.values?.map((data: any)=>{
            return DataLineChart.fromSQL(data);
        })|| [];   

        return lines;
    }   

    async loadMetricBanner(): Promise<void>{
        const totalPurchaseValue = await this.countPurchaseValueCards();
        const totalMarketValue = await this.countMarketValueCards();

        let metricBannerResult = new MetricBannerResult();
        metricBannerResult.progressMarketPercentage = await this.getMonthlyMarketProgressPercentage(totalMarketValue);
        metricBannerResult.progressPurchasePercentage = await this.getMonthlyPurchaseProgressPercentage(totalPurchaseValue);
        metricBannerResult.totalMarketValue = totalMarketValue;
        metricBannerResult.totalPurchaseValue = totalPurchaseValue;

        this.setMetricBannerResult(metricBannerResult);
    }

    async loadDashboard(){    
        const [totalCard, totalMissingCard, totalAcquiredCard] = await Promise.all([
            this.countCards(),
            this.countMissingCards(),
            this.countAcquiredCards(),
        ]);

        let dashboardResult = new DashboardResult();
        dashboardResult.totalCard = totalCard;
        dashboardResult.totalMissingCard = totalMissingCard;
        dashboardResult.totalAcquiredCard = totalAcquiredCard;
        dashboardResult.averagePrice = this.getAveragePrice(await this.countPurchaseValueCards(), totalCard);
        dashboardResult.percentageCompletion = this.getPercentage(totalAcquiredCard, totalCard);

        this.setDashboardResult(dashboardResult);
    }

    async loadExpensiveCardResult(){    
        Promise.all([
            this.getMostExpensiveCard(),
        ])
        .then((result) => {
            let expensiveCardResult = new ExpensiveCardResult();  
            expensiveCardResult.cards = result[0];

            this.setExpensiveCardResult(expensiveCardResult);
        });
    }

    async loadCollectionValueChartResult(periods: string[]){    
        Promise.all([
            this.getTotalPurchaseChart(periods[0], periods[1]), 
            this.getTotalMarketValueChart(periods[0], periods[1]),
        ])
        .then((result) => {
            let collectionValueChartResult = new CollectionValueChartResult();  
            collectionValueChartResult.totalValueChart = this.chartService.buildLineArea(result[0], result[1]);

            this.setCollectionValueChartResult(collectionValueChartResult); 
        });   
    }

    async loadBreakdownChartResult(){    
        Promise.all([
            this.getBreakdownCategoryChart(),
            this.getBreakdownAcquisitionChart(),
        ])
        .then((result) => {
            let breakdownChartResult = new BreakdownChartResult();  
            breakdownChartResult.categoryChart = this.chartService.buildPie(result[0], true);
            breakdownChartResult.acquisitionChart = this.chartService.buildPie(result[1]);

            this.setBreakdownChartResult(breakdownChartResult);
        });    
    }

    async loadAdvancementResult(){    
        Promise.all([
            this.getPercentageGenerationCompletion(1),
            this.getPercentageGenerationCompletion(2),
            this.getPercentageLegendaryCompletion(),
            this.getPercentageGlobalCompletion(),
        ])
        .then((result) => {
            let advancementResult = new AdvancementResult();  
            advancementResult.percentageCompletionGeneration1 = result[0];
            advancementResult.percentageCompletionGeneration2 = result[1];
            advancementResult.percentageCompletionLegendary = result[2];
            advancementResult.percentageCompletionGlobal = result[3];

            this.setAdvancementResult(advancementResult);
        });    
    }

    setMetricBannerResult(value: MetricBannerResult): void{
        this._metricBannerResult.set({...value})
    }

    setDashboardResult(value: DashboardResult): void{
        this._dashboardResult.set({...value})
    }

    setExpensiveCardResult(value: ExpensiveCardResult): void{
        this._expensiveCardResult.set({...value})
    }

    setCollectionValueChartResult(value: CollectionValueChartResult): void{
        this._collectionValueChartResult.set({...value})
    }

    setBreakdownChartResult(value: BreakdownChartResult): void{
        this._breakdownChartResult.set({...value})
    }

    setAdvancementResult(value: AdvancementResult): void{
        this._advancementResult.set({...value})
    }
}
