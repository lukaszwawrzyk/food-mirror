import React from 'react';
import { Link } from '@tanstack/react-router';

import { useNavigationItems } from '../../core/navigation/useNavigationItems';
import { PageHeader } from '../../shared/components/layout/PageHeader';
import { Page } from '../../shared/components/layout/Page';
import { VStack, Grid } from '../../shared/components/layout';
import { ListItemCard } from '../../shared/components/cards';
import { useTranslation } from '../../core/i18n';

export const CatalogPage: React.FC = () => {
    const { desktop } = useNavigationItems();
    const { t } = useTranslation();

    const catalogItem = desktop.find(item => item.to === '/catalog');
    const catalogItems = catalogItem?.children || [];

    return (
        <Page>
            <PageHeader
                title={t('navigation.catalog')}
                description={t('catalog.description')}
                icon={catalogItem?.icon ? <catalogItem.icon className="h-6 w-6" /> : undefined}
            />

            <Grid className="grid-cols-2 lg:grid-cols-3 gap-4">
                {catalogItems.map((item) => (
                    <Link key={item.to} to={item.to} className="block group">
                        <ListItemCard interactive className="feature-card h-full">
                            <VStack gap={4} className="items-center text-center py-6 px-4 sm:py-8 sm:px-6">
                                {item.icon && (
                                    <div className="p-3 sm:p-4 rounded-xl bg-primary/15 text-primary border border-primary/25 group-hover:bg-primary group-hover:text-primary-foreground group-hover:scale-105 transition-all duration-200">
                                        <item.icon className="h-6 w-6 sm:h-8 sm:w-8" />
                                    </div>
                                )}
                                <h3 className="text-sm sm:text-base font-semibold text-foreground group-hover:text-primary transition-colors">
                                    {item.label}
                                </h3>
                            </VStack>
                        </ListItemCard>
                    </Link>
                ))}
            </Grid>
        </Page>
    );
};
