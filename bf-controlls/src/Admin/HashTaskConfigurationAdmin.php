<?php
declare(strict_types=1);

namespace BfControlls\Admin;

use BfControlls\Attribute\AsAdmin;
use BfControlls\Entity\HashTaskConfiguration;
use BfControlls\Form\Type\MinMaxNumberType;
use Sonata\AdminBundle\Admin\AbstractAdmin;
use Sonata\AdminBundle\Datagrid\DatagridMapper;
use Sonata\AdminBundle\Datagrid\ListMapper;
use Sonata\AdminBundle\Form\FormMapper;
use Symfony\Component\Form\Extension\Core\Type\ChoiceType;
use Symfony\Component\Form\Extension\Core\Type\EmailType;

#[AsAdmin(
    entity: HashTaskConfiguration::class,
    group: 'Hash Tasks',
    label: 'Hash Queue',
    priority: 10
)]
class HashTaskConfigurationAdmin extends AbstractAdmin {
    
    protected function configureFormFields(FormMapper $form): void {
        $form
            ->with('Details')
                ->add('name', null, [
                    'label' => 'Name'
                ])
                ->add('email', EmailType::class, [
                    'label' => 'E-mail'
                ])
                ->add('correctHash', null, [
                    'label' => 'Hash'
                ])
            ->end()
            ->with('Configuration')
                // ->add('algorithm')
                // ->add('pepper')
                ->add('characterConfig', ChoiceType::class, [
                    'label' => 'Character constraints',
                    'choices' => [
                        'Numbers' => 'numbers',
                        'Letters' => 'letters',
                        'Capitals' => 'caps',
                        'Specials' => 'specials'
                    ],
                    'multiple' => true,
                    'expanded' => true
                ])
                ->add('lengthConfig', MinMaxNumberType::class, [
                    'label' => 'Length constraints',
                    'max_required' => false,
                    'min_required' => true,
                    'min' => 1,
                    'max' => 24,
                    'required' => false
                ])
            ->end()
        ;
    }
    
    protected function configureListFields(ListMapper $list): void {
        $list
            ->addIdentifier('id')
            ->add('name')
            ->add('email')
            ->add('correctPlain')
            ->add('status', 'choice', [
                'choices' => [
                    'resolved' => 'Resolved',
                    'processing' => 'Processing',
                    null => 'None'
                ],
                'editable' => true
            ])
            ->add('resolved', 'boolean')
            ->add('_actoins', 'actions', [
                'actions' => [
                    'edit' => [],
                    'delete' => []
                ]
            ])
        ;
    }
    
    protected function configureDatagridFilters(DatagridMapper $filter): void {
        $filter
            ->add('resolved')
        ;
    }
}
