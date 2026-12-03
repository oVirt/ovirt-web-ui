/* eslint-env jest */
import { fromJS } from 'immutable'
import { getVmTemplateProvisioning, isTemplateVmIndependent, templateNameRenderer, userFormatOfBytes } from '_/helpers'

describe('test userFormatOfBytes', function () {
  it('B to KiB', function () {
    const b = 1024
    expect(userFormatOfBytes(b))
      .toMatchObject({ str: '1.0 KiB', rounded: '1.0', suffix: 'KiB' })
  })

  it('B to MiB (1.5 MiB)', function () {
    const b = (1024 ** 2) + (500 * 1024)
    expect(userFormatOfBytes(b))
      .toMatchObject({ str: '1.5 MiB', rounded: '1.5', suffix: 'MiB' })
  })

  it('B to MiB (7.6 MiB)', function () {
    const b = (7 * 1024 ** 2) + (600 * 1024)
    expect(userFormatOfBytes(b))
      .toMatchObject({ str: '7.6 MiB', rounded: '7.6', suffix: 'MiB' })
  })

  it('MiB to GiB', function () {
    const b = 1538
    expect(userFormatOfBytes(b, 'MiB'))
      .toMatchObject({ str: '1.5 GiB', rounded: '1.5', suffix: 'GiB' })
  })
})

describe('test isTemplateVmIndependent', function () {
  const template = fromJS({
    id: '#template',
    disks: [
      { id: '#disk_1', storageDomainId: '#sd_1' },
      { id: '#disk_2', storageDomainId: '#sd_2' },
    ],
  })

  const templateDisks = [
    { id: '#disk_1', storageDomainId: '#sd_1', isFromTemplate: true },
    { id: '#disk_2', storageDomainId: '#sd_2', isFromTemplate: true },
  ]
  const newDisk = { id: '#new_disk', storageDomainId: '#sd_3' }

  it('desktop VM with template disks in the template storage domains depends on the template', function () {
    expect(isTemplateVmIndependent({ optimizedFor: 'desktop', disks: templateDisks, template })).toBe(false)
  })

  it('disks added in the wizard do not make a desktop VM independent', function () {
    expect(isTemplateVmIndependent({ optimizedFor: 'desktop', disks: [...templateDisks, newDisk], template })).toBe(false)
  })

  it('desktop VM with a template disk moved to another storage domain is independent', function () {
    const disks = [templateDisks[0], { ...templateDisks[1], storageDomainId: '#sd_3' }]
    expect(isTemplateVmIndependent({ optimizedFor: 'desktop', disks, template })).toBe(true)
  })

  it.each(['server', 'high_performance'])('%s VM is always independent', function (optimizedFor) {
    expect(isTemplateVmIndependent({ optimizedFor, disks: templateDisks, template })).toBe(true)
  })
})

describe('test getVmTemplateProvisioning', function () {
  const blankTemplateId = '00000000-0000-0000-0000-000000000000'

  it('VM thin provisioned on a template depends on it', function () {
    expect(getVmTemplateProvisioning({ templateId: '#t', originalTemplateId: '#t', blankTemplateId }))
      .toEqual({ templateId: '#t', provisioning: 'thin' })
  })

  it('VM cloned from a template has the Blank template and the template as original', function () {
    expect(getVmTemplateProvisioning({ templateId: blankTemplateId, originalTemplateId: '#t', blankTemplateId }))
      .toEqual({ templateId: '#t', provisioning: 'clone' })
  })

  it('VM created from the Blank template gets no provisioning', function () {
    expect(getVmTemplateProvisioning({ templateId: blankTemplateId, originalTemplateId: blankTemplateId, blankTemplateId }))
      .toEqual({ templateId: blankTemplateId, provisioning: undefined })
  })

  it('VM without an original template is thin if it has a template', function () {
    expect(getVmTemplateProvisioning({ templateId: '#t', blankTemplateId }))
      .toEqual({ templateId: '#t', provisioning: 'thin' })
    expect(getVmTemplateProvisioning({ templateId: blankTemplateId, blankTemplateId }))
      .toEqual({ templateId: blankTemplateId, provisioning: undefined })
  })
})

describe('test templateNameRenderer', function () {
  const msg = {
    templateWithThinProvisioning: ({ templateName }) => `${templateName} (Thin/Dependent)`,
    templateWithCloneProvisioning: ({ templateName }) => `${templateName} (Clone/Independent)`,
  }
  const template = fromJS({ name: 'fedora', version: { name: 'base version' } })

  it('renders the name and version name', function () {
    expect(templateNameRenderer(template)).toEqual('fedora (base version)')
    expect(templateNameRenderer(fromJS({ name: 'fedora', version: {} }))).toEqual('fedora')
  })

  it('adds the provisioning when given', function () {
    expect(templateNameRenderer(template, { provisioning: 'thin', msg })).toEqual('fedora (base version) (Thin/Dependent)')
    expect(templateNameRenderer(template, { provisioning: 'clone', msg })).toEqual('fedora (base version) (Clone/Independent)')
  })
})
