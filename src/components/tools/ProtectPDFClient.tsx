'use client';

import FileWorkbench from '@/components/tool/FileWorkbench';
import { useFileJob } from '@/components/tool/useFileJob';
import { Field, OptionGrid, TextInput, Toggle } from '@/components/tool/Controls';

interface Options {
  userPassword: string;
  confirmPassword: string;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowEditing: boolean;
}

export default function ProtectPDFClient() {
  const job = useFileJob<Options>({
    accept: 'application/pdf,.pdf',
    multiple: false,
    initialOptions: {
      userPassword: '',
      confirmPassword: '',
      allowPrinting: true,
      allowCopying: false,
      allowEditing: false,
    },
    run: async (files, options, context) => {
      if (!options.userPassword) throw new Error('Enter a password first.');
      if (options.userPassword !== options.confirmPassword) {
        throw new Error('The two passwords do not match.');
      }
      context.progress(0.2, 'Encrypting with AES-256');
      // Loaded on demand: the encryption build of pdf-lib is only needed here.
      const { protectPdf } = await import('@/lib/pdf/protect');
      const bytes = await protectPdf(await files[0].arrayBuffer(), options);
      context.progress(1, 'Done');
      return [
        {
          name: files[0].name.replace(/\.pdf$/i, '') + '-protected.pdf',
          blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }),
          note: 'AES-256 encrypted · needs the password to open',
        },
      ];
    },
  });

  const mismatch =
    job.options.confirmPassword.length > 0 &&
    job.options.userPassword !== job.options.confirmPassword;

  return (
    <FileWorkbench
      job={job}
      actionLabel="Encrypt PDF"
      dropLabel="Drop a PDF here"
      dropHint="PDF · encrypted in your browser"
      options={
        <div className="flex flex-col gap-4">
          <OptionGrid cols={2}>
            <Field label="Password" htmlFor="protect-password" hint="Needed to open the file.">
              <TextInput
                id="protect-password"
                type="password"
                value={job.options.userPassword}
                onChange={(userPassword) => job.setOptions({ userPassword })}
              />
            </Field>
            <Field
              label="Confirm password"
              htmlFor="protect-confirm"
              hint={mismatch ? 'Does not match yet.' : 'There is no way to recover a lost password.'}
            >
              <TextInput
                id="protect-confirm"
                type="password"
                value={job.options.confirmPassword}
                onChange={(confirmPassword) => job.setOptions({ confirmPassword })}
              />
            </Field>
          </OptionGrid>
          <OptionGrid cols={3}>
            <Toggle
              checked={job.options.allowPrinting}
              onChange={(allowPrinting) => job.setOptions({ allowPrinting })}
              label="Allow printing"
            />
            <Toggle
              checked={job.options.allowCopying}
              onChange={(allowCopying) => job.setOptions({ allowCopying })}
              label="Allow copying text"
            />
            <Toggle
              checked={job.options.allowEditing}
              onChange={(allowEditing) => job.setOptions({ allowEditing })}
              label="Allow editing"
            />
          </OptionGrid>
        </div>
      }
    />
  );
}
