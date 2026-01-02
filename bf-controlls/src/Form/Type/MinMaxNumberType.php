<?php
declare(strict_types=1);

namespace BfControlls\Form\Type;

use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\IntegerType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;
use Symfony\Component\Validator\Constraints as Assert;


class MinMaxNumberType extends AbstractType {
    public function buildForm(FormBuilderInterface $builder, array $options): void {

        $constraints = [
            $options['min'] !== null ?
                new Assert\GreaterThanOrEqual(
                    value: $options['min'],
                    message: 'Input value mus be at least %d'
                ) : null,
            $options['max'] !== null ? 
                new Assert\LessThanOrEqual(
                    value: $options['max'],
                    message: 'Input value must be at most %d'
                ) : null 
        ];


        $builder
            ->add('min', IntegerType::class, [
                'label' => $options['min_label'],
                'required' => $options['min_required'],
                'constraints' => \array_filter($constraints, fn(mixed $v) => $v !== null)
                
            ])
            ->add('max', IntegerType::class, [
                'label' => $options['max_label'],
                'required' => $options['max_required'],
                'constraints' => \array_filter($constraints, fn(mixed $v) => $v !== null)
            ])
        ;
    }

    public function configureOptions(OptionsResolver $resolver): void {
        $resolver
            ->setDefaults([
                'min_label' => 'Min',
                'max_label' => 'Max',
                'min_required' => true,
                'max_required' => true,
                'min' => 0,
                'max' => null
            ])
            ->setAllowedTypes('min_label', ['string', 'bool'])
            ->setAllowedTypes('max_label', ['string', 'bool'])
            ->setAllowedTypes('min_required', ['bool'])
            ->setAllowedTypes('max_required', ['bool'])
            ->setAllowedTypes('min', ['int', 'null'])
            ->addAllowedTypes('max', ['int', 'null'])
        ;
    }
}