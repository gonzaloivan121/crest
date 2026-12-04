import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MASTER_DATA_REPOSITORY } from '../../data/master-data.store';
import { getDashboardMetrics } from '../../domain/dashboard-metrics';
import { entityKinds, entityLabels } from '../../domain/master-data';
import { MetricCard } from '../../shared/metric-card/metric-card';
import { PageHeader } from '../../shared/page-header/page-header';

@Component({
  imports: [MetricCard, PageHeader, RouterLink],
  selector: 'app-dashboard-page',
  templateUrl: './dashboard-page.html',
})
export class DashboardPage {
  private readonly repository = inject(MASTER_DATA_REPOSITORY);

  protected readonly metrics = computed(() =>
    getDashboardMetrics(this.repository.snapshot()),
  );
  protected readonly entityCounts = computed(() =>
    entityKinds.map((kind) => ({
      kind,
      label: entityLabels[kind],
      count: this.repository.list(kind).length,
    })),
  );
}
