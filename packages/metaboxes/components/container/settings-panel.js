import { dispatch, select, useSelect } from '@wordpress/data';
import { createPortal, useEffect, useMemo, useRef, useState } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { compareConditionalValues, focusComplexField, getDependentValue, getFieldValidationError } from '@carbon-fields/core';
import { getOptionsSourceValue } from '../../utils/dependent-select';

const sectionParam = 'cf-section';

function buildSections( container ) {
	const sections = container.settings.panel_sections;
	const assigned = new Set( [
		...sections.flatMap( ( section ) => section.fields ),
		...( container.settings.sidebar_sections || [] ).flatMap( ( section ) => section.fields )
	] );
	const usedIds = new Set( sections.map( ( section ) => section.id ) );
	const result = [];
	const addLegacySection = ( title, fields, id ) => {
		if ( ! fields.length ) {
			return;
		}
		while ( usedIds.has( id ) ) {
			id += '-settings';
		}
		usedIds.add( id );
		result.push( { id, title, fields } );
		fields.forEach( ( name ) => assigned.add( name ) );
	};
	Object.entries( container.settings.tabs || {} ).forEach( ( [ title, names ], index ) => {
		// Legacy tab titles support HTML. Use their text in the panel navigation.
		const parsed = new DOMParser().parseFromString( title, 'text/html' );
		addLegacySection( parsed.body.textContent, names.filter( ( name ) => ! assigned.has( name ) ), 'tab-' + ( index + 1 ) );
	} );
	addLegacySection( __( 'General', 'carbon-fields-ui' ), container.fields.filter( ( field ) => ! assigned.has( field.name ) ).map( ( field ) => field.name ), 'general' );
	const roots = sections.filter( ( section ) => ! section.parent );
	for ( const root of roots ) {
		result.push( root, ...sections.filter( ( section ) => section.parent === root.id ) );
	}
	return result;
}

function urlForSection( id, base = window.location.href ) {
	const url = new URL( base );
	url.searchParams.set( sectionParam, id );
	return url;
}

function normalizeSearch( value ) {
	return value.normalize( 'NFKD' ).replace( /[\u0300-\u036f]/g, '' ).toLocaleLowerCase();
}

function visibleSectionIds( sections, fieldsByBaseName, getField ) {
	const visible = new Set();
	for ( const section of sections ) {
		if ( section.parent && ! visible.has( section.parent ) ) {
			continue;
		}
		const { relation, rules } = section.conditional_logic || {};
		const matches = ( rule ) => {
			const field = getField( fieldsByBaseName.get( rule.field ) );
			if ( ! field ) {
				return false;
			}
			const value = field.dependent_options ? getDependentValue( field, getOptionsSourceValue( field, getField ), field.value ) : field.value;
			if ( [ 'INCLUDES', 'EXCLUDES' ].includes( rule.compare ) && ! Array.isArray( value ) && typeof value !== 'string' ) {
				return false;
			}
			return compareConditionalValues( value, rule.compare, rule.value );
		};
		if ( ! rules?.length || ( relation === 'OR' ? rules.some( matches ) : rules.every( matches ) ) ) {
			visible.add( section.id );
		}
	}
	return Array.from( visible );
}

function fieldLocations( sections, fieldByName, getField ) {
	const locations = new Map();
	const visit = ( field, section, rootName, groups, path ) => {
		if ( ! field || field.hidden ) {
			return;
		}
		const label = field.label || field.option_label;
		locations.set( field.id, { field, section, rootName, groups, path: [ ...path, label ].filter( Boolean ) } );
		if ( field.type !== 'complex' ) {
			return;
		}
		field.value.forEach( ( group, index ) => {
			const titleField = group.fields.find( ( child ) => child.base_name === 'title' );
			const title = titleField && getField( titleField.id )?.value;
			const row = typeof title === 'string' && title.trim()
				? title.trim()
				/* translators: %d: the position of a repeated entry in a settings field. */
				: sprintf( __( 'Entry %d', 'carbon-fields-ui' ), index + 1 );
			for ( const child of group.fields ) {
				visit( getField( child.id ), section, rootName, { ...groups, [ field.id ]: group.id }, [ ...path, label, row ] );
			}
		} );
	};
	for ( const section of sections ) {
		for ( const name of section.fields ) {
			visit( getField( fieldByName.get( name )?.id ), section, name, {}, [ section.title ] );
		}
	}
	return locations;
}

export default function SettingsPanel( { container, renderField, serverError, onReveal } ) {
	const sections = useMemo( () => buildSections( container ), [ container ] );
	const fieldByName = useMemo( () => new Map( container.fields.map( ( field ) => [ field.name, field ] ) ), [ container ] );
	const fieldIdByBaseName = useMemo( () => new Map( container.fields.map( ( field ) => [ field.base_name, field.id ] ) ), [ container ] );
	const readSection = () => new URL( window.location.href ).searchParams.get( sectionParam );
	const [ requested, setRequested ] = useState( readSection );
	const [ query, setQuery ] = useState( '' );
	const [ problems, setProblems ] = useState( null );
	const [ saving, setSaving ] = useState( false );
	const [ saved ] = useState( () => new URLSearchParams( window.location.search ).get( 'settings-updated' ) === 'true' );
	const focusFrame = useRef();
	const submitting = useRef( false );
	const search = useRef();
	const resultsList = useRef();
	const toolbar = document.getElementById( container.id + '-toolbar' );
	const form = toolbar?.closest( 'form' );
	const { dirty, availableIds } = useSelect( ( stores ) => {
		const store = stores( 'carbon-fields/metaboxes' );
		return {
			dirty: store.isDirty(),
			availableIds: visibleSectionIds( sections, fieldIdByBaseName, store.getFieldById ).join( ' ' )
		};
	}, [ sections, fieldIdByBaseName ] );
	const available = new Set( availableIds.split( ' ' ).filter( Boolean ) );
	const visibleSections = sections.filter( ( section ) => available.has( section.id ) );
	const current = available.has( requested ) ? requested : visibleSections[ 0 ]?.id;
	const words = normalizeSearch( query.trim() ).split( /\s+/ );
	const results = query.trim() ? [ ...visibleSections, ...( container.settings.sidebar_sections || [] ) ].flatMap( ( section, index ) => {
		const entries = [ { section, key: 'section-' + index, label: section.title } ];
		for ( const name of section.fields ) {
			const ref = fieldByName.get( name );
			const field = ref && select( 'carbon-fields/metaboxes' ).getFieldById( ref.id );
			if ( field?.label && field.type !== 'hidden' && select( 'carbon-fields/core' ).isFieldVisible( field.id ) ) {
				entries.push( { section, field, key: field.id, label: field.label } );
			}
		}
		return entries.filter( ( { label } ) => words.every( ( word ) => normalizeSearch( label ).includes( word ) ) );
	} ).slice( 0, 12 ) : [];

	const openSection = ( id, fieldId ) => {
		if ( id ) {
			const url = urlForSection( id );
			url.searchParams.delete( 'settings-updated' );
			if ( id !== current ) {
				window.history.pushState( null, '', url );
				setRequested( id );
			}
		}
		if ( fieldId ) {
			cancelAnimationFrame( focusFrame.current );
			focusFrame.current = requestAnimationFrame( () => focusComplexField( document, fieldId ) );
		}
	};

	const showProblem = ( { field, section, rootName, groups, control, error, carbonError } ) => {
		openSection( section?.id );
		if ( field ) {
			if ( carbonError ) {
				dispatch( 'carbon-fields/core' ).markAsInvalid( field.id, error );
			}
			onReveal( field.id, groups, rootName );
		} else if ( control ) {
			cancelAnimationFrame( focusFrame.current );
			focusFrame.current = requestAnimationFrame( () => {
				control.scrollIntoView( { block: 'center' } );
				control.focus( { preventScroll: true } );
			} );
		}
	};

	useEffect( () => {
		if ( serverError?.fieldId ) {
			const section = visibleSections.find( ( candidate ) => candidate.fields.includes( serverError.rootName ) );
			openSection( section?.id );
			cancelAnimationFrame( focusFrame.current );
			focusFrame.current = requestAnimationFrame( () => {
				focusFrame.current = requestAnimationFrame( () => focusComplexField( document, serverError.fieldId ) );
			} );
		}
	}, [ serverError ] );

	useEffect( () => {
		const onPopState = () => setRequested( readSection() );
		window.addEventListener( 'popstate', onPopState );
		return () => {
			window.removeEventListener( 'popstate', onPopState );
			cancelAnimationFrame( focusFrame.current );
		};
	}, [] );

	useEffect( () => {
		if ( requested && requested !== current ) {
			const url = new URL( window.location.href );
			if ( current ) {
				url.searchParams.set( sectionParam, current );
			} else {
				url.searchParams.delete( sectionParam );
			}
			window.history.replaceState( window.history.state, '', url );
			setRequested( current );
			setProblems( null );
		}
	}, [ requested, current ] );

	useEffect( () => {
		if ( ! dirty ) {
			return;
		}
		const warn = ( event ) => {
			if ( submitting.current ) {
				return;
			}
			event.preventDefault();
			event.returnValue = '';
		};
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ dirty ] );

	useEffect( () => {
		if ( ! form ) {
			return;
		}
		const languageLinks = form.querySelectorAll( '.cf-settings-toolbar .nav-tab-wrapper a' );
		languageLinks.forEach( ( link ) => {
			const url = new URL( link.href );
			if ( current ) {
				url.searchParams.set( sectionParam, current );
			} else {
				url.searchParams.delete( sectionParam );
			}
			link.href = url.href;
		} );
	}, [ form, current ] );

	useEffect( () => {
		if ( ! form ) {
			return;
		}
		const clearProblem = () => setProblems( null );
		const submit = ( event ) => {
			const store = select( 'carbon-fields/metaboxes' );
			const visibility = select( 'carbon-fields/core' );
			const findFieldNode = ( id ) => form.querySelector( '[data-cf-field-id="' + CSS.escape( id ) + '"]' );
			const canValidate = ( element ) => ! element?.closest( '.cf-field[hidden], [data-cf-section-unavailable]' );
			const activeSections = new Set( visibleSectionIds( sections, fieldIdByBaseName, store.getFieldById ) );
			const locations = fieldLocations(
				[ ...sections.filter( ( section ) => activeSections.has( section.id ) ), ...( container.settings.sidebar_sections || [] ) ],
				fieldByName,
				store.getFieldById
			);
			const errors = new Map();

			for ( const [ id, location ] of locations ) {
				const { field } = location;
				if ( ( ! field.required && field.type !== 'link' ) || ! visibility.isFieldVisible( id ) || ! canValidate( findFieldNode( id ) ) ) {
					continue;
				}
				const value = field.dependent_options ? getDependentValue( field, getOptionsSourceValue( field, store.getFieldById ), field.value ) : field.value;
				const error = getFieldValidationError( field, value );
				if ( error ) {
					errors.set( id, { ...location, error, carbonError: true } );
				}
			}

			for ( const control of form.querySelectorAll( 'input:invalid, textarea:invalid, select:invalid' ) ) {
				if ( ! canValidate( control ) ) {
					continue;
				}
				const wrapper = control.closest( '[data-cf-field-id]' );
				const id = wrapper?.dataset.cfFieldId;
				const location = locations.get( id );
				if ( location && ! visibility.isFieldVisible( id ) ) {
					continue;
				}
				if ( ! errors.has( id ) ) {
					const sectionId = control.closest( '[data-cf-section]' )?.dataset.cfSection;
					const section = sections.find( ( candidate ) => candidate.id === sectionId );
					const label = control.labels?.[ 0 ]?.textContent.trim() || control.getAttribute( 'aria-label' );
					errors.set( id || control, { section, path: [ section?.title, label ].filter( Boolean ), ...location, control, error: control.validationMessage } );
				}
			}

			// A registered field was checked above with its current value. A pending
			// validation effect may still be holding its previous lock.
			const locked = store.isSavingLocked( ( id ) =>
				! store.getFieldById( id ) && id !== 'carbon-fields-lazy-' + container.id
			);
			if ( errors.size || locked ) {
				event.preventDefault();
				const invalid = Array.from( errors.values() );
				setProblems( invalid );
				if ( invalid.length ) {
					showProblem( invalid[ 0 ] );
				}
				return;
			}
			if ( current ) {
				const url = urlForSection( current );
				url.searchParams.delete( 'settings-updated' );
				form.action = url.href;
			}
			submitting.current = true;
			setSaving( true );
		};
		const resetSubmit = () => {
			submitting.current = false;
			setSaving( false );
		};
		form.addEventListener( 'submit', submit );
		form.addEventListener( 'input', clearProblem );
		window.addEventListener( 'pageshow', resetSubmit );
		return () => {
			form.removeEventListener( 'submit', submit );
			form.removeEventListener( 'input', clearProblem );
			window.removeEventListener( 'pageshow', resetSubmit );
		};
	}, [ form, container, current, sections, fieldByName, fieldIdByBaseName, onReveal ] );

	const openResult = ( entry ) => {
		setQuery( '' );
		openSection( entry.section.id, entry.field?.id || fieldByName.get( entry.section.fields[ 0 ] )?.id );
	};

	const searchKey = ( event ) => {
		if ( event.key === 'Escape' ) {
			setQuery( '' );
			search.current.focus();
		}
		if ( event.key === 'Enter' && event.target === search.current ) {
			event.preventDefault();
			if ( results.length ) {
				openResult( results[ 0 ] );
			}
		}
		if ( event.key === 'ArrowDown' || event.key === 'ArrowUp' ) {
			const buttons = Array.from( resultsList.current?.querySelectorAll( 'button' ) || [] );
			if ( ! buttons.length ) {
				return;
			}
			event.preventDefault();
			const index = buttons.indexOf( event.target );
			const next = event.key === 'ArrowDown' ? index + 1 : ( index < 0 ? buttons.length - 1 : index - 1 );
			( buttons[ next ] || search.current ).focus();
		}
	};

	return (
		<div className="cf-settings-panel">
			{ toolbar && createPortal(
				<div className="cf-settings-controls">
					<div className="cf-settings-search" onKeyDown={ searchKey } onBlur={ ( event ) => {
						if ( ! event.currentTarget.contains( event.relatedTarget ) ) {
							setQuery( '' );
						}
					} }>
						<span className="dashicons dashicons-search" aria-hidden="true" />
						<input ref={ search } type="search" className="cf-settings-search__input" placeholder={ __( 'Find a setting…', 'carbon-fields-ui' ) } aria-label={ __( 'Find a setting', 'carbon-fields-ui' ) } value={ query } onChange={ ( event ) => setQuery( event.target.value ) } />
						{ query.trim() && (
							<div className="cf-settings-search__results" ref={ resultsList }>
								{ results.length ? results.map( ( entry ) => (
									<button type="button" key={ entry.key } onClick={ () => openResult( entry ) }>
										<strong>{ entry.label }</strong>
										{ entry.field && <small>{ entry.section.title }</small> }
									</button>
								) ) : <p role="status">{ __( 'No settings found.', 'carbon-fields-ui' ) }</p> }
							</div>
						) }
					</div>
					<div className="cf-settings-controls__actions">
						<span className="cf-settings-status" data-dirty={ dirty } role="status">
							{ dirty ? __( 'Unsaved changes', 'carbon-fields-ui' ) : ( saved ? __( 'Settings saved.', 'carbon-fields-ui' ) : '' ) }
						</span>
						<button type="submit" name="publish" value="1" className="button button-primary" disabled={ saving }>{ saving ? __( 'Saving…', 'carbon-fields-ui' ) : toolbar.dataset.saveLabel }</button>
					</div>
					{ ( serverError || problems ) && (
						<div className="cf-settings-problem" role="alert">
							{ serverError && <p>{ [ serverError.label, serverError.message ].filter( Boolean ).join( ' · ' ) }</p> }
							{ problems && <p>{ __( 'Check the required fields before saving.', 'carbon-fields-ui' ) }</p> }
							{ !! problems?.length && (
								<ul>
									{ problems.map( ( problem, index ) => (
										<li key={ problem.field?.id || index }>
											<button type="button" className="button-link" onClick={ () => showProblem( problem ) }>
												{ problem.path.join( ' → ' ) || __( 'Show field', 'carbon-fields-ui' ) }
											</button>
											{ ' · ' }{ problem.error }
										</li>
									) ) }
								</ul>
							) }
						</div>
					) }
				</div>,
				toolbar
			) }
			{ !! visibleSections.length && (
				<nav className="cf-settings-nav" aria-label={ __( 'Settings sections', 'carbon-fields-ui' ) }>
					<ul>
						{ visibleSections.map( ( section ) => (
							<li key={ section.id }>
								<a href={ urlForSection( section.id ).href } className={ section.parent ? 'cf-settings-nav__child-link' : undefined } aria-current={ section.id === current ? 'location' : undefined } onClick={ ( event ) => {
									if ( event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ) {
										return;
									}
									event.preventDefault();
									openSection( section.id );
								} }>
									{ section.icon && <span className={ 'dashicons ' + section.icon } aria-hidden="true" /> }
									{ section.title }
								</a>
							</li>
						) ) }
					</ul>
				</nav>
			) }
			<div className="cf-settings-content">
				{ sections.map( ( section ) => (
					<section key={ section.id } data-cf-section={ section.id } data-cf-section-unavailable={ available.has( section.id ) ? undefined : '' } aria-label={ section.title } hidden={ section.id !== current }>
						<header className="cf-settings-content__heading">
							<h2>{ section.title }</h2>
							{ section.description && <p>{ section.description }</p> }
						</header>
						<div className="cf-container__fields">
							{ section.fields.map( ( name ) => fieldByName.get( name ) ).filter( Boolean ).map( renderField ) }
						</div>
					</section>
				) ) }
			</div>
		</div>
	);
}
