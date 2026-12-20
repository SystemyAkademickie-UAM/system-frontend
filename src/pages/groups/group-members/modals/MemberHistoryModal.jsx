/**
 * @file MemberHistoryModal.jsx
 * @description Okno modalne z historią wybranego uczestnika otwierane z menu 3 kropek na liście członków (/members).
 */

import { Button, Modal } from '../../../../components/ui/index.js';
import StudentHistoryPanel from '../../group-profile-history/StudentHistoryPanel.jsx';

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {object | null} props.member
 * @param {string | number} props.groupId
 * @param {() => void} props.onClose
 */
export default function MemberHistoryModal({
  isOpen,
  member,
  groupId,
  onClose,
}) {
  const nickname = member?.nickname?.trim() || '';
  const legalName = member?.legalName?.trim() || [member?.firstName, member?.lastName].filter(Boolean).join(' ').trim();
  const subtitle = nickname && legalName && nickname !== legalName
    ? `${nickname} (${legalName})`
    : (nickname || legalName || member?.email || undefined);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Historia użytkownika"
      subtitle={subtitle}
      size="xl"
      showFooter={false}
    >
      {isOpen && member?.accountId ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <StudentHistoryPanel
            groupId={groupId}
            studentAccountId={member.accountId}
            compact
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Zamknij
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
