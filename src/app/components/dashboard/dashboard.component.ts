import { Component, DestroyRef, inject, OnInit, Signal, signal} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DashboardResult } from 'src/app/models/DashboardResult';
import { CardService } from 'src/app/services/card.service';
import { StatistiqueService } from 'src/app/services/statistique.service';

@Component({
    standalone: false,
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit {
  private destroyRef = inject(DestroyRef);

  protected displayDashboard = signal<boolean | undefined>(true);

  protected dashboardResult: Signal<DashboardResult>;

  constructor(private statistiqueService: StatistiqueService, private cardService: CardService) {
    this.dashboardResult =  this.statistiqueService.dashboardResult;
    
    this.cardService.cardsChanged
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.statistiqueService.refreshDashboard();
      });
  }
  
  ngOnInit() {
    this.statistiqueService.refreshDashboard();
  }

  onDisplayDashboard(){
    this.setDisplayDashboard(!this.displayDashboard());
  }

  onAnimationDone(event: any){
    if (this.displayDashboard() === false){
      this.setDisplayDashboard(undefined);
    }
  }

  setDisplayDashboard(value: boolean | undefined){
    this.displayDashboard.set(value)
  } 
}
