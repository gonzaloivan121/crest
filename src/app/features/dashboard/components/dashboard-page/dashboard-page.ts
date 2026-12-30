import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { AuthService } from '../../../../core/services/auth-service/auth.service';
import { MASTER_DATA_REPOSITORY } from '../../../../core/services/master-data-store/master-data.store';
import { getDashboardMetrics } from '../../../../domain/dashboard-metrics';
import { entityKinds, entityLabels } from '../../../../domain/master-data';
import { MetricCard } from '../../../../shared/components/metric-card/metric-card';
import { PageHeader } from '../../../../shared/components/page-header/page-header';
import { Badge } from '../../../../shared/components/badge/badge';

@Component({
  imports: [Badge, MetricCard, PageHeader, RouterLink, NgIcon],
  selector: 'app-dashboard-page',
  templateUrl: './dashboard-page.html',
})
export class DashboardPage {
  private readonly repository = inject(MASTER_DATA_REPOSITORY);
  protected readonly auth = inject(AuthService);

  protected readonly metrics = computed(() => {
    const data = this.repository.snapshot();
    return getDashboardMetrics({
      ...data,
      packages: this.auth.hasPermission('packages', 'Read') ? data.packages : [],
      tags: this.auth.hasPermission('tags', 'Read') ? data.tags : [],
      employees: this.auth.hasPermission('employees', 'Read') ? data.employees : [],
    }).filter((metric) =>
      metric.label === 'Active packages' || metric.label === 'Low quantity'
        ? this.auth.hasPermission('packages', 'Read')
        : metric.label === 'Available tags'
          ? this.auth.hasPermission('tags', 'Read')
          : this.auth.hasPermission('employees', 'Read'),
    );
  });
  protected readonly entityCounts = computed(() =>
    entityKinds
      .filter((kind) => this.auth.hasPermission(kind, 'Read'))
      .map((kind) => ({
        kind,
        label: entityLabels[kind],
        count: this.repository.list(kind).length,
      })),
  );
}
