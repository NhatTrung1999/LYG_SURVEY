import idFlag from 'flag-icons/flags/4x3/id.svg';
import mmFlag from 'flag-icons/flags/4x3/mm.svg';
import cnFlag from 'flag-icons/flags/4x3/cn.svg';
import usFlag from 'flag-icons/flags/4x3/us.svg';
import vnFlag from 'flag-icons/flags/4x3/vn.svg';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const FLAGS: Record<string, string> = {
  vn: vnFlag,
  us: usFlag,
  cn: cnFlag,
  mm: mmFlag,
  id: idFlag,
};

export function LanguageSwitcher({
  className,
  expandOnHover = false,
}: {
  className?: string;
  expandOnHover?: boolean;
}) {
  const { i18n } = useTranslation();
  const current = LANGUAGES.find((language) => language.code === i18n.resolvedLanguage);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex h-9 items-center rounded-full border border-white/30 bg-white/10 text-sm font-medium text-white backdrop-blur-sm transition-colors outline-none hover:bg-white/15',
          expandOnHover
            ? 'group overflow-hidden px-2.5 data-popup-open:px-4'
            : 'gap-2 px-4 py-2',
          className,
        )}
      >
        {current && (
          <img
            src={FLAGS[current.country]}
            alt=""
            className="h-3.5 w-5 shrink-0 rounded-xs object-cover"
          />
        )}
        {expandOnHover ? (
          <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-[max-width,opacity,margin-left] duration-500 ease-in-out group-hover:ml-2 group-hover:max-w-32 group-hover:opacity-100 group-data-popup-open:ml-2 group-data-popup-open:max-w-32 group-data-popup-open:opacity-100">
            {current?.label}
          </span>
        ) : (
          current?.label
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 rounded-2xl border-sky-100 p-2 shadow-xl">
        <DropdownMenuRadioGroup
          value={i18n.resolvedLanguage}
          onValueChange={(value) => {
            if (value) i18n.changeLanguage(value);
          }}
        >
          {LANGUAGES.map((language) => (
            <DropdownMenuRadioItem
              key={language.code}
              value={language.code}
              className="whitespace-nowrap rounded-lg py-2 pl-2 text-sm data-checked:font-semibold data-checked:text-sky-700 [&_svg]:text-sky-600 focus:bg-sky-50 focus:text-sky-700"
            >
              <img
                src={FLAGS[language.country]}
                alt=""
                className="mr-1.5 h-3.5 w-5 rounded-xs object-cover"
              />
              {language.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
