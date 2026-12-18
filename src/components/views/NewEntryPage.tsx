import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { CategoryNode } from '../../../shared/types';
import { LocalEntryEditor } from '../entry/LocalEntryEditor';

interface NewEntryPageProps {
  categoriesBySlug: Record<string, CategoryNode>;
  validSlugs: Set<string>;
  localEditable: boolean;
  onDataMutated: () => void;
}

export const NewEntryPage: React.FC<NewEntryPageProps> = ({
  categoriesBySlug,
  validSlugs,
  localEditable,
  onDataMutated,
}) => {
  const navigate = useNavigate();
  const [params] = useSearchParams();

  if (!localEditable) {
    return (
      <div>
        <h1 className="page-h1">新建条目</h1>
        <p>新建条目功能仅在仓库维护者本地运行 <span className="mono">npm run dev</span> 时开启。</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-h1">新建维基词条</h1>
      <LocalEntryEditor
        initial={
          params.get('slug')
            ? ({
                slug: params.get('slug')!,
                title: '',
                entry_type: 'article',
                categories: [],
                verification_status: 'verified',
                body_md: '',
              } as any)
            : null
        }
        categoriesBySlug={categoriesBySlug}
        validSlugs={validSlugs}
        onSaved={(slug) => {
          onDataMutated();
          navigate(`/wiki/${slug}`);
        }}
        onCancel={() => navigate(-1)}
      />
    </div>
  );
};
