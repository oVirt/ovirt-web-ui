import React from 'react'
import PropTypes from 'prop-types'
import { connect } from 'react-redux'
import { enumMsg, withMsg } from '_/intl'
import { generateUnique } from '_/helpers'
import { NIC_SHAPE } from '../dataPropTypes'

import {
  createNicInterfacesList,
  createVNicProfileList,
  sortNicsDisks,
  suggestNicName,
  isNicNameUnique,
  isNicNameValid,
} from '_/components/utils'

import {
  TableComposable,
  Tbody,
  Th,
  Thead,
  Td,
  Tr,
} from '@patternfly/react-table'

import {
  Button,
  ButtonVariant,
  EmptyState,
  EmptyStateIcon,
  EmptyStateBody,
  EmptyStateSecondaryActions,
  HelperText,
  HelperTextItem,
  Title,
  TextInput,
  Tooltip,
} from '@patternfly/react-core'

import {
  AddCircleOIcon,
  CheckIcon,
  PencilAltIcon,
  TimesIcon,
  TrashIcon,
  UndoIcon,
} from '@patternfly/react-icons/dist/esm/icons'

import style from './style.css'
import { EMPTY_VNIC_PROFILE_ID } from '_/constants'

import NicNameWithLabels from './NicNameWithLabels'
import SelectBox from '_/components/SelectBox'

const NIC_INTERFACE_DEFAULT = 'virtio'

const isChangedFromTemplate = ({ original }, { name, vnicProfileId, deviceType }) =>
  !!original && (
    original.name !== name ||
    original.vnicProfileId !== vnicProfileId ||
    original.deviceType !== deviceType
  )

const Networking = ({
  msg,
  locale,
  dataCenterId,
  cluster,
  id: idPrefix = 'create-vm-wizard-nics',
  vnicProfiles,
  nics,
  onUpdate,
}) => {
  const columnNames = {
    nicName: msg.createVmNetTableHeaderNicName(),
    vnicProfile: msg.createVmNetTableHeaderVnicProfile(),
    deviceType: msg.createVmNetTableHeaderType(),
  }
  const nicIterfaces = createNicInterfacesList(msg)
  const vnicList = createVNicProfileList(vnicProfiles, { locale, msg }, { dataCenterId, cluster })
  const translateVnic = (vnicProfileId) => vnicList.find(({ id }) => id === vnicProfileId)?.value ?? msg.createVmNetUnknownVnicProfile()
  const translateDevice = (deviceType) => deviceType ? enumMsg('NicInterface', deviceType, msg) : ''

  const nicList = sortNicsDisks([...nics], locale)
  // template NICs marked for removal stay in the list (so they can be restored)
  // but don't count for name suggestions or uniqueness
  const activeNics = nics.filter(({ isRemoved }) => !isRemoved)

  const editInProgress = nics.find(({ underConstruction }) => underConstruction)
  const onCreateNic = () => {
    onUpdate({
      valid: false,
      create: {
        id: generateUnique('NEW_'),
        name: '',
        underConstruction: {
          name: suggestNicName(activeNics),
          deviceType: NIC_INTERFACE_DEFAULT,
          vnicProfileId: EMPTY_VNIC_PROFILE_ID,
        },
      },
    })
  }

  return (
    <div className={style['settings-container']} id={idPrefix}>
      { nicList.length === 0 && (
        <EmptyState variant="xl" isFullHeight>
          <EmptyStateIcon icon={AddCircleOIcon}/>
          <Title headingLevel="h4" size="lg">
            {msg.createVmNetEmptyTitle()}
          </Title>

          <EmptyStateBody>
            {msg.createVmNetEmptyInfo()}
          </EmptyStateBody>
          <EmptyStateSecondaryActions>
            <Button onClick={onCreateNic}>{msg.nicActionCreateNew()}</Button>
          </EmptyStateSecondaryActions>
        </EmptyState>
      ) }

      { nicList.length > 0 && (
        <>
          <div className={style['action-buttons']}>
            <Button isDisabled={editInProgress} onClick={onCreateNic}>
              {msg.nicActionCreateNew()}
            </Button>
          </div>
          <div className={style['nic-table']}>
            <TableComposable
              aria-label={msg.nic()}
              variant='compact'
            >
              <Thead>
                <Tr>
                  <Th>{columnNames.nicName}</Th>
                  <Th>{columnNames.vnicProfile}</Th>
                  <Th>{columnNames.deviceType}</Th>
                </Tr>
              </Thead>
              <Tbody>
                {nicList.map(({ id, underConstruction, ...rest }) => {
                  const { name, vnicProfileId, deviceType } = underConstruction ?? rest
                  const { isFromTemplate, isChanged, isRemoved } = rest
                  const isValid = isNicNameUnique(activeNics, { name, id }) && isNicNameValid(name)
                  const removedClass = isRemoved ? style['nic-removed'] : undefined
                  return (
                    <Tr key={id}>
                      <Td dataLabel={columnNames.nicName} className={removedClass}>
                        {!underConstruction && <NicNameWithLabels {...{ id, name, isFromTemplate, isChanged }} />}
                        {underConstruction && (
                          <>
                            <TextInput
                              id={`${id}-name-edit`}
                              type='text'
                              validated={isValid ? 'default' : 'error'}
                              value={name}
                              onChange={value => onUpdate({
                                valid: isValid,
                                update: {
                                  id,
                                  underConstruction: {
                                    name: value,
                                    deviceType,
                                    vnicProfileId,
                                  },
                                },
                              })}
                            />
                            {!isValid && (
                              <HelperText>
                                <HelperTextItem variant="error" hasIcon>
                                  {msg.createVmWizardNetVNICNameRules()}
                                </HelperTextItem>
                              </HelperText>
                            )}
                          </>
                        )}
                      </Td>
                      <Td dataLabel={columnNames.vnicProfile} className={removedClass}>
                        {!underConstruction && translateVnic(vnicProfileId)}
                        {underConstruction && (
                          <SelectBox
                            id={`${id}-vnic-profile-edit`}
                            items={vnicList.map(item => ({ ...item, isDefault: item.id === EMPTY_VNIC_PROFILE_ID }))}
                            selected={ vnicProfileId}
                            onChange={value => onUpdate({
                              valid: isValid,
                              update: {
                                id,
                                underConstruction: {
                                  name,
                                  deviceType,
                                  vnicProfileId: value,
                                },
                              },
                            })}
                          />
                        )}
                      </Td>
                      <Td dataLabel={columnNames.deviceType} className={removedClass}>
                        {!underConstruction && translateDevice(deviceType)}
                        {underConstruction && (
                          <SelectBox
                            id={`${id}-device-edit`}
                            items={nicIterfaces.map(item => ({ ...item, isDefault: item.id === NIC_INTERFACE_DEFAULT }))}
                            selected={ deviceType}
                            onChange={value => onUpdate({
                              valid: isValid,
                              update: {
                                id,
                                underConstruction: {
                                  name,
                                  deviceType: value,
                                  vnicProfileId,
                                },
                              },
                            })}
                          />
                        )}
                      </Td>
                      <Td modifier='fitContent'>
                        {[
                          !underConstruction && !isRemoved && {
                            ariaLabel: msg.edit(),
                            id: `${id}-edit`,
                            icon: (<PencilAltIcon/>),
                            isDisabled: editInProgress,
                            onClick: () => onUpdate({
                              valid: true,
                              update: {
                                id,
                                underConstruction: {
                                  name,
                                  deviceType,
                                  vnicProfileId,
                                },
                              },
                            }),
                          },
                          underConstruction && {
                            ariaLabel: msg.save(),
                            id: `${id}-save`,
                            icon: (<CheckIcon/>),
                            isDisabled: !isValid,
                            onClick: () => onUpdate({
                              valid: true,
                              update: {
                                id,
                                name,
                                deviceType,
                                vnicProfileId,
                                isChanged: isChangedFromTemplate(rest, { name, deviceType, vnicProfileId }),
                                underConstruction: undefined,
                              },
                            }),
                          },
                          underConstruction && {
                            ariaLabel: msg.cancel(),
                            id: `${id}-cancel`,
                            icon: (<TimesIcon/>),
                            onClick: () => onUpdate({
                              valid: true,
                              remove: !rest.name && id,
                              update: {
                                id,
                                underConstruction: undefined,
                              },
                            }),
                          },
                          !underConstruction && !isRemoved && {
                            ariaLabel: msg.delete(),
                            id: `${id}-delete`,
                            icon: (<TrashIcon/>),
                            isDisabled: editInProgress,
                            // template NICs exist on the new VM as soon as it is created, so
                            // keep them in the list and delete them after the VM is created
                            onClick: () => onUpdate(isFromTemplate
                              ? { update: { id, isRemoved: true } }
                              : { remove: id }
                            ),
                          },
                          isRemoved && {
                            ariaLabel: msg.undo(),
                            id: `${id}-undo`,
                            icon: (<UndoIcon/>),
                            isDisabled: editInProgress || !isNicNameUnique(activeNics, { name, id }),
                            onClick: () => onUpdate({ update: { id, isRemoved: false } }),
                          },
                        ].filter(Boolean)
                          .map(({ ariaLabel, ...rest }) => (
                            <Tooltip key={ariaLabel} content={ariaLabel}>
                              <Button
                                variant={ButtonVariant.link}
                                aria-label={ariaLabel}
                                { ...rest}
                              />
                            </Tooltip>
                          ))}
                      </Td>
                    </Tr>
                  )
                })}
              </Tbody>
            </TableComposable>
          </div>
        </>
      ) }
    </div>
  )
}

Networking.propTypes = {
  id: PropTypes.string,
  nics: PropTypes.arrayOf(PropTypes.shape(NIC_SHAPE)).isRequired,

  clusterId: PropTypes.string.isRequired, // eslint-disable-line react/no-unused-prop-types
  dataCenterId: PropTypes.string.isRequired,

  cluster: PropTypes.object.isRequired,
  vnicProfiles: PropTypes.object.isRequired,

  onUpdate: PropTypes.func.isRequired,

  msg: PropTypes.object.isRequired,
  locale: PropTypes.string.isRequired,
}

export default connect(
  (state, { clusterId }) => ({
    cluster: state.clusters.get(clusterId),
    vnicProfiles: state.vnicProfiles,
  })
)(withMsg(Networking))
