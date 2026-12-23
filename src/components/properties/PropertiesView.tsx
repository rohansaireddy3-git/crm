import React, { useMemo, useState } from 'react';
import { Building2, LayoutGrid, List, MapPin } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { PropertyCategory } from '../../types/crm';
import { StatusTag } from '../common/StatusTag';

const CATEGORIES: ('All' | PropertyCategory)[] = [
  'All',
  'Apartments',
  'Villas',
  'Residential Plots',
  'Commercial Properties',
  'Open Plots',
];

function PropertyImage({ src, alt, type }: { src: string; alt: string; type: PropertyCategory }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-slate-400 p-4">
        <Building2 className="h-8 w-8 mb-1.5 text-slate-400" />
        <span className="text-xs font-medium text-slate-500 text-center">{type}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

export function PropertiesView() {
  const { data } = useCrm();
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [category, setCategory] = useState<'All' | PropertyCategory>('All');

  const activeProperties = useMemo(
    () => data.properties.filter((p) => p.status !== 'Sold Out'),
    [data.properties]
  );

  const filteredProperties = useMemo(() => {
    if (category === 'All') return activeProperties;
    return activeProperties.filter((p) => p.type === category);
  }, [activeProperties, category]);

  const availableUnitsAll = activeProperties.reduce((s, p) => s + p.availableUnits, 0);
  const totalUnitsAll = activeProperties.reduce((s, p) => s + p.totalUnits, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Property Catalogue
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Active inventory listings (<span className="font-mono">{availableUnitsAll}</span> units
            available across <span className="font-mono">{activeProperties.length}</span> active
            projects of <span className="font-mono">{totalUnitsAll}</span> total units)
          </p>
        </div>

        <div className="flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200 shrink-0 w-fit">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 ${
              viewMode === 'grid' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 ${
              viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200 w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              category === cat
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid or Table */}
      {filteredProperties.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
          No active properties found in this category.
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProperties.map((prop) => {
            const soldPct =
              prop.totalUnits > 0 ? Math.round((prop.soldUnits / prop.totalUnits) * 100) : 0;

            return (
              <div
                key={prop.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 relative overflow-hidden">
                  <PropertyImage src={prop.imageUrl} alt={prop.projectName} type={prop.type} />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-mono">{prop.id}</span>
                      <StatusTag status={prop.status} />
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-slate-900">
                      {prop.projectName}
                    </h2>
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{prop.location}</span>
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      {prop.type} · {prop.configurations}
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-slate-500">Price Range</span>
                      <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                        {prop.priceRangeLabel}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-600">
                          Inventory:{' '}
                          <strong className="font-mono text-emerald-700">
                            {prop.availableUnits} avail
                          </strong>{' '}
                          / <span className="font-mono">{prop.totalUnits}</span>
                        </span>
                        <span className="font-mono text-slate-700 font-medium">{soldPct}% sold</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-full transition-all"
                          style={{ width: `${soldPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-1 text-[11px] font-mono text-slate-400 truncate">
                      RERA: {prop.reraId}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                  <th className="py-3 px-4">Property ID</th>
                  <th className="py-3 px-4">Project Name</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Available</th>
                  <th className="py-3 px-4 text-right">Price Range</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredProperties.map((prop) => (
                  <tr key={prop.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-mono text-slate-500">{prop.id}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{prop.projectName}</td>
                    <td className="py-3 px-4 text-slate-600">{prop.location}</td>
                    <td className="py-3 px-4 text-slate-700">{prop.type}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {prop.totalUnits}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {prop.availableUnits}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      {prop.priceRangeLabel}
                    </td>
                    <td className="py-3 px-4">
                      <StatusTag status={prop.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
